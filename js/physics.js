// Physics utilities

const Physics = {
    // Axis-Aligned Bounding Box Collision
    checkCollision(rect1, rect2) {
        return (
            rect1.x < rect2.x + rect2.width &&
            rect1.x + rect1.width > rect2.x &&
            rect1.y < rect2.y + rect2.height &&
            rect1.y + rect1.height > rect2.y
        );
    },

    // AABB but only checks vertical passing (for platforms)
    // Needs to check if the bottom of rect1 just crossed the top of rect2
    checkPlatformCollision(rect1, pastY, rect2) {
        // Was above last frame, and is hitting or below this frame
        if (pastY + rect1.height <= rect2.y && rect1.y + rect1.height >= rect2.y) {
            // Horizontal check
            if (rect1.x < rect2.x + rect2.width && rect1.x + rect1.width > rect2.x) {
                return true;
            }
        }
        return false;
    }
};
