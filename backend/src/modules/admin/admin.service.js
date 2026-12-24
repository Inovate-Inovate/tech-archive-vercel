const adminRepository = require('./admin.repository');
const ApiError = require('../../utils/ApiError');
const { HTTP_STATUS } = require('../../utils/constants');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

function assertValidPostId(id) {
  if (!UUID_PATTERN.test(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid post ID format');
  }
}

function assertValidTagId(id) {
  if (!UUID_PATTERN.test(id)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Invalid tag ID format');
  }
}

function slugify(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function mapTag(tag) {
  return {
    id: tag.id,
    name: tag.name,
    slug: tag.slug,
    description: tag.description || null,
    createdAt: tag.createdAt,
    postCount: tag._count?.posts ?? 0,
  };
}

function mapPost(post) {
  return {
    id: post.id,
    title: post.title,
    coverImage: post.coverImage,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
    deletedAt: post.deletedAt,
    author: post.author,
    deletedBy: post.deletedBy || null,
    tags: (post.tags || []).map((postTag) => postTag.tags).filter(Boolean),
  };
}

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

async function getStats() {
  return adminRepository.getStats();
}

async function listPosts(query = {}) {
  const status = query.status === undefined ? 'active' : query.status;
  if (!['active', 'deleted'].includes(status)) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Status must be active or deleted');
  }

  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const skip = (page - 1) * limit;

  const [posts, totalPosts] = await adminRepository.findPosts({
    status,
    search,
    skip,
    take: limit,
  });

  const totalPages = Math.ceil(totalPosts / limit);

  return {
    posts: posts.map(mapPost),
    pagination: {
      page,
      limit,
      totalPosts,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
}

async function deletePost(id, adminId) {
  assertValidPostId(id);

  const post = await adminRepository.findPostById(id);
  if (!post) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Post not found');
  }
  if (post.deletedAt) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Post is already deleted');
  }

  const updated = await adminRepository.softDelete(id, adminId);
  return { id: updated.id, deletedAt: updated.deletedAt };
}

async function restorePost(id) {
  assertValidPostId(id);

  const post = await adminRepository.findPostById(id);
  if (!post) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Post not found');
  }
  if (!post.deletedAt) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'Post is not deleted');
  }

  const updated = await adminRepository.restore(id);
  return { id: updated.id };
}

const MAX_BULK_TAGS = 100;

async function listTags(query = {}) {
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  const page = parsePositiveInt(query.page, 1);
  const limit = Math.min(parsePositiveInt(query.limit, DEFAULT_LIMIT), MAX_LIMIT);
  const skip = (page - 1) * limit;

  const [tags, totalTags] = await adminRepository.findTags({
    search,
    skip,
    take: limit,
  });

  const totalPages = Math.ceil(totalTags / limit);

  return {
    tags: tags.map(mapTag),
    pagination: {
      page,
      limit,
      totalTags,
      totalPages,
      hasNext: page < totalPages,
      hasPrevious: page > 1,
    },
  };
}

async function createTagsBulk(body = {}) {
  const input = Array.isArray(body.tags) ? body.tags : null;
  if (!input) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Tags must be provided as an array');
  }
  if (input.length === 0) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Add at least one tag');
  }
  if (input.length > MAX_BULK_TAGS) {
    throw new ApiError(
      HTTP_STATUS.BAD_REQUEST,
      `You can add at most ${MAX_BULK_TAGS} tags at once`
    );
  }

  const existing = await adminRepository.findAllTagIdentities();
  const existingNames = new Set(existing.map((tag) => tag.name.toLowerCase()));
  const existingSlugs = new Set(existing.map((tag) => tag.slug.toLowerCase()));
  const seenNames = new Set();
  const skipped = [];
  const pending = [];

  input.forEach((rawTag, index) => {
    const source = typeof rawTag === 'string' ? { name: rawTag } : rawTag || {};
    const name = typeof source.name === 'string' ? source.name.trim().replace(/\s+/g, ' ') : '';
    const description =
      typeof source.description === 'string'
        ? source.description.trim().slice(0, 200)
        : null;

    if (!name) {
      skipped.push({ name: name || `#${index + 1}`, reason: 'Name is required' });
      return;
    }
    if (name.length > 50) {
      skipped.push({ name: name.slice(0, 50), reason: 'Name is too long (max 50 characters)' });
      return;
    }

    const nameKey = name.toLowerCase();
    if (existingNames.has(nameKey) || seenNames.has(nameKey)) {
      skipped.push({ name, reason: 'Tag already exists' });
      return;
    }

    let baseSlug = slugify(name);
    if (!baseSlug) {
      skipped.push({ name, reason: 'Name must contain letters or numbers' });
      return;
    }

    let slug = baseSlug;
    let suffix = 2;
    while (existingSlugs.has(slug) || pending.some((tag) => tag.slug === slug)) {
      slug = `${baseSlug}-${suffix}`;
      suffix += 1;
    }

    seenNames.add(nameKey);
    existingSlugs.add(slug);
    pending.push({
      name,
      slug,
      description: description || null,
    });
  });

  const created = await adminRepository.createTags(pending);

  return {
    created: created.map((tag) => ({
      id: tag.id,
      name: tag.name,
      slug: tag.slug,
      createdAt: tag.createdAt,
    })),
    skipped,
  };
}

async function deleteTag(id) {
  assertValidTagId(id);

  const tag = await adminRepository.findTagById(id);
  if (!tag) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Tag not found');
  }

  const removedPostLinks = await adminRepository.deleteTag(id);
  return {
    id: tag.id,
    name: tag.name,
    removedPostLinks,
  };
}

module.exports = {
  getStats,
  listPosts,
  deletePost,
  restorePost,
  listTags,
  createTagsBulk,
  deleteTag,
};
