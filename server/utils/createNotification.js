
import Notification from "../models/Notification.js";

const createNotification = async ({
  recipient,
  sender = null,
  message,
  type,
  relatedProject = null,
  relatedTask = null,
}) => {
  try {
    if (!recipient || !message || !type) {
      throw new Error(
        "Recipient, message, and notification type are required."
      );
    }

    const notification = await Notification.create({
      recipient,
      sender,
      message,
      type,
      relatedProject,
      relatedTask,
    });

    return notification;
  } catch (error) {
    // Notification failures should not interrupt the main operation.
    console.error("Notification creation failed:", error.message);

    return null;
  }
};

export default createNotification;
