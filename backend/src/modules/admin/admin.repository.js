const { prisma } = require('../../config/prisma');

const postInclude = {
  author: {
    select: { id: true, username: true, displayname: true, avatar: true },
  },
  deletedBy: {
    select: { id: true, username: true, displayname: true },
  },
  tags: {
    select: {
      tags: { select: { id: true, name: true, slug: true } },
    },
  },
};

const NEW_REGISTRATION_WINDOW_DAYS = 30;
const RECENT_REGISTRATIONS_LIMIT = 6;

async function getStats() {
  const since = new Date(
    Date.now() - NEW_REGISTRATION_WINDOW_DAYS * 24 * 60 * 60 * 1000
  );

  const [totalUsers, newUsers, totalPosts, deletedPosts, recentUsers] =
    await prisma.$transaction([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: { gte: since } } }),
      prisma.post.count({ where: { deletedAt: null } }),
      prisma.post.count({ where: { deletedAt: { not: null } } }),
      prisma.user.findMany({
        orderBy: { createdAt: 'desc' },
        take: RECENT_REGISTRATIONS_LIMIT,
        select: {
          id: true,
          username: true,
          displayname: true,
          avatar: true,
          emailVerified: true,
          createdAt: true,
        },
      }),
    ]);

  return {
    totalUsers,
    newUsers,
    newUsersWindowDays: NEW_REGISTRATION_WINDOW_DAYS,
    totalPosts,
    deletedPosts,
    recentUsers,
  };
}

function buildPostWhere(status, search) {
  const where = {
    deletedAt: status === 'deleted' ? { not: null } : null,
  };

  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { author: { username: { contains: search, mode: 'insensitive' } } },
      { author: { displayname: { contains: search, mode: 'insensitive' } } },
    ];
  }

  return where;
}

async function findPosts({ status, search, skip, take }) {
  const where = buildPostWhere(status, search);
  const orderBy = status === 'deleted' ? { deletedAt: 'desc' } : { createdAt: 'desc' };

  return prisma.$transaction([
    prisma.post.findMany({
      where,
      orderBy,
      skip,
      take,
      include: postInclude,
    }),
    prisma.post.count({ where }),
  ]);
}

async function findPostById(id) {
  return prisma.post.findUnique({
    where: { id },
    include: postInclude,
  });
}

async function softDelete(id, deletedById) {
  return prisma.post.update({
    where: { id },
    data: { deletedAt: new Date(), deletedById },
  });
}

async function restore(id) {
  return prisma.post.update({
    where: { id },
    data: { deletedAt: null, deletedById: null },
  });
}

function buildTagWhere(search) {
  if (!search) return {};
  return {
    OR: [
      { name: { contains: search, mode: 'insensitive' } },
      { slug: { contains: search, mode: 'insensitive' } },
    ],
  };
}

async function findTags({ search, skip, take }) {
  const where = buildTagWhere(search);

  return prisma.$transaction([
    prisma.tags.findMany({
      where,
      orderBy: { name: 'asc' },
      skip,
      take,
      select: {
        id: true,
        name: true,
        slug: true,
        description: true,
        createdAt: true,
        _count: {
          select: {
            posts: { where: { post: { deletedAt: null } } },
          },
        },
      },
    }),
    prisma.tags.count({ where }),
  ]);
}

async function findAllTagIdentities() {
  return prisma.tags.findMany({
    select: { name: true, slug: true },
  });
}

async function createTags(tagData) {
  if (tagData.length === 0) return [];

  return prisma.$transaction(
    tagData.map((data) =>
      prisma.tags.create({
        data,
        select: { id: true, name: true, slug: true, createdAt: true },
      })
    )
  );
}

async function findTagById(id) {
  return prisma.tags.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      slug: true,
      _count: { select: { posts: true } },
    },
  });
}

async function deleteTag(id) {
  const [removedLinks] = await prisma.$transaction([
    prisma.postTag.deleteMany({ where: { tagId: id } }),
    prisma.tags.delete({ where: { id } }),
  ]);

  return removedLinks.count;
}

module.exports = {
  getStats,
  findPosts,
  findPostById,
  softDelete,
  restore,
  findTags,
  findAllTagIdentities,
  createTags,
  findTagById,
  deleteTag,
  NEW_REGISTRATION_WINDOW_DAYS,
};
