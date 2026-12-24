const { prisma } = require("../../config/prisma");
const { mapPostToFeedCard } = require("./feed.mapper");
const NotFoundError = require("../../errors/NotFoundError");

const getAllPosts = async (page,limit,username) => {

    const skip = (page-1)*limit;

    const [posts,totalPosts] = await prisma.$transaction([ 
    prisma.post.findMany({
        where: { deletedAt: null },
        skip,
        take:limit,
        select: {
            id: true,
            title: true,
            coverImage: true,
            createdAt: true,
            author: {
                select: {
                    username: true,
                    avatar: true
                }
            },
            tags:{
                select:{
                    tags:{
                        select:{
                            name:true
                        }
                    }
                }
            },
            bookmarks: {
                where: { username },
                select: { postId: true },
                take: 1
            },
        },
        orderBy:{
            createdAt : "desc"
        }
    }),
    prisma.post.count({ where: { deletedAt: null } })
    ])

    const mappedPosts = posts.map(mapPostToFeedCard);

    const totalPages = Math.ceil(totalPosts/limit);

    return {
        posts: mappedPosts,
        pagination: {
            page,
            limit,
            totalPosts,
            totalPages,
            hasNext: page < totalPages,
            hasPrevious: page>1
        }
    }
};

module.exports = {
    getAllPosts
};