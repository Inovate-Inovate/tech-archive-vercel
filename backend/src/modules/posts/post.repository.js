const { prisma } = require('../../config/prisma');

const postInclude = {
  author: {
    select: { id: true, username: true, displayname: true, avatar: true },
  },
  tags: {
    select: {tags:{select:{id:true,name:true,slug:true}}},
  },
};

async function findAll({ author, search }) {
  const where = { deletedAt: null };
  if (author) where.author = { username: author };
  if (search) {
    where.OR = [
      { title: { contains: search, mode: 'insensitive' } },
      { content: { contains: search, mode: 'insensitive' } },
    ];
  }

  const posts = await prisma.post.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: postInclude,
  });

  return posts;
}

async function findById(id, username) {
  return prisma.post.findFirst({
    where: { id, deletedAt: null },
    include: {
      ...postInclude,
      ...(username
        ? {
            bookmarks: {
              where: { username },
              select: { postId: true },
              take: 1,
            },
          }
        : {}),
    },
  });
}

async function create(data) {
  const { tagIds = [], ...postData } = data;

  return prisma.post.create({
    data: {...postData,
      tags: {create: tagIds.map((tagId) => ({
          tags: {
            connect: {
              id: tagId,
            },
          },
        })),
      },
    },
    include: postInclude,
  });
}

async function update(id, data) {
  const { tagIds, ...postData } = data;

  const updateData = {...postData,};
  if (tagIds) {
    updateData.tags = {
      deleteMany: {},
      create: tagIds.map((tagId) => ({
        tags: {
          connect: {
            id: tagId,
          },
        },
      })),
    };
  }

  return prisma.post.update({
    where: { id },
    data: updateData,
    include: postInclude,
  });
}

async function findByAuthorAndGithubUrl(authorId, githubUrl) {
  return prisma.post.findFirst({
    where: { authorId, githubUrl },
  });
}

async function softDelete(id, deletedById) {
  return prisma.post.update({
    where: { id },
    data: { deletedAt: new Date(), deletedById },
  });
}

module.exports = { findAll, findById, create, update, softDelete, findByAuthorAndGithubUrl };
