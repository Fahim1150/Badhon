const asObject = (document) =>
    document && typeof document.toObject === "function"
        ? document.toObject()
        : { ...document };

const getId = (value) => {
    if (!value) {
        return null;
    }

    return String(typeof value === "object" && value._id ? value._id : value);
};

const serializeBloodRequest = (document, viewer = {}) => {
    const request = asObject(document);
    const viewerId = viewer.userId ? String(viewer.userId) : null;
    const isAdmin = viewer.role === "ADMIN";
    const isOwner = viewerId && getId(request.requester) === viewerId;

    if (isAdmin || isOwner) {
        return request;
    }

    const acceptedByViewer = viewerId &&
        request.status === "Matched" &&
        getId(request.matchedDonorUser) === viewerId &&
        Array.isArray(request.responses) &&
        request.responses.some(
            (response) =>
                response.status === "Accepted" &&
                getId(response.user) === viewerId
        );

    delete request.requester;
    delete request.matchedDonor;
    delete request.responses;

    if (!acceptedByViewer) {
        delete request.contactNumber;
        delete request.notes;
    }

    return request;
};

const serializeUser = (document) => {
    const user = asObject(document);

    return {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
    };
};

module.exports = { serializeBloodRequest, serializeUser };
