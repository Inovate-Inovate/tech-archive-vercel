const { prisma } = require("../../config/prisma");
const bookmarkRepository = require('./bookmark.repository');
const ApiError = require('../../utils/ApiError');
const { HTTP_STATUS } = require('../../utils/constants');
const { mapPostToFeedCard } = require("../feed/feed.mapper");

async function toggleBookmark(username, postId) {
    const post = await prisma.post.findFirst({
        where: { id: postId, deletedAt: null },
        select: { id: true },
    });
    if (!post) {
        throw new ApiError(HTTP_STATUS.NOT_FOUND, 'Post not found');
    }

    const bookmark = await bookmarkRepository.findBookmark(username, postId);
    if (bookmark) {
        await bookmarkRepository.deleteBookmark(username, postId);
        return {
            bookmarked: false
        }
    }
    await bookmarkRepository.createBookmark(username, postId);
    return {
        bookmarked: true
    }
}

const getAllPosts = async (page,limit,username) => {

    const skip = (page-1)*limit;

    const bookmarkWhere = {
        username,
        post: { deletedAt: null },
    };

    const [posts,totalPosts] = await prisma.$transaction([ 
    prisma.bookmark.findMany({
        skip,
        take:limit,
        where: bookmarkWhere,
        orderBy:{
            createdAt : "desc"
        },
        include:{post:{select: {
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
        }}
        }
    }),
    prisma.bookmark.count({ where: bookmarkWhere })
    ])

    const mappedPosts = posts.map((bookmark) => ({
        ...mapPostToFeedCard(bookmark.post),
        bookmarked: true
    }));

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

module.exports = { toggleBookmark , getAllPosts}