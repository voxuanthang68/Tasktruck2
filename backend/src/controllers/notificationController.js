import Notification from '../models/Notification.js';

export const getNotifications = async (req, res, next) => {
  try {
    const { daDoc } = req.query;
    let filter = { nguoiNhan: req.user.userId };
    
    if (daDoc !== undefined) {
      filter.daDoc = daDoc === 'true';
    }

    const notifications = await Notification.find(filter)
      .populate('liQuanTu', 'tenCongViec')
      .sort({ ngayTao: -1 });

    res.json({
      success: true,
      notifications
    });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await Notification.findByIdAndUpdate(
      id,
      { daDoc: true },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Thông báo không tồn tại'
      });
    }

    res.json({
      success: true,
      message: 'Đánh dấu đã đọc thành công',
      notification
    });
  } catch (error) {
    next(error);
  }
};

export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { nguoiNhan: req.user.userId, daDoc: false },
      { daDoc: true }
    );

    res.json({
      success: true,
      message: 'Đánh dấu tất cả thông báo đã đọc'
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    await Notification.findByIdAndDelete(id);

    res.json({
      success: true,
      message: 'Xóa thông báo thành công'
    });
  } catch (error) {
    next(error);
  }
};
