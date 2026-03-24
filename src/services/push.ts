import { Expo, ExpoPushMessage } from 'expo-server-sdk';
import User from '../models/User';
import Vaccination from '../models/Vaccination';
import Notification from '../models/Notification';
import { logger } from './logger';

const expo = new Expo({ accessToken: process.env.EXPO_ACCESS_TOKEN });

export async function sendPushNotification(
  pushToken: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  if (!Expo.isExpoPushToken(pushToken)) {
    logger.warn(`Invalid Expo push token: ${pushToken}`);
    return;
  }

  const message: ExpoPushMessage = {
    to: pushToken,
    sound: 'default',
    title,
    body,
    data,
    priority: 'high',
  };

  try {
    const chunks = expo.chunkPushNotifications([message]);
    for (const chunk of chunks) {
      const ticketChunk = await expo.sendPushNotificationsAsync(chunk);
      ticketChunk.forEach((ticket) => {
        if (ticket.status === 'error') {
          logger.error(`Push notification error: ${ticket.message}`);
        }
      });
    }
  } catch (err) {
    logger.error('Failed to send push notification:', err);
  }
}

export async function sendBroadcastNotification(
  title: string,
  body: string,
  type: any = 'general',
  data?: Record<string, unknown>
): Promise<void> {
  try {
    // Get all active users with push tokens
    const users = await User.find({
      expoPushToken: { $exists: true, $ne: null },
      is_active: true
    }).select('_id expoPushToken');

    if (!users.length) return;

    // Send push to valid tokens
    const messages: ExpoPushMessage[] = users
      .filter((u) => u.expoPushToken && Expo.isExpoPushToken(u.expoPushToken))
      .map((u) => ({
        to: u.expoPushToken!,
        sound: 'default' as const,
        title,
        body,
        data,
      }));

    const chunks = expo.chunkPushNotifications(messages);
    for (const chunk of chunks) {
      await expo.sendPushNotificationsAsync(chunk);
    }
    logger.info(`Broadcast notification sent to ${messages.length} users.`);
  } catch (error) {
    logger.error('Failed to send broadcast notification:', error);
  }
}

/**
 * Cron job: Send vaccination reminders for doses due in 1 day
 */
export async function sendVaccinationReminders(): Promise<void> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const dateStr = tomorrow.toISOString().split('T')[0];

  try {
    const vaccinations = await Vaccination.find({
      scheduledDate: dateStr,
      status: 'upcoming'
    });

    if (!vaccinations.length) return;

    for (const v of vaccinations) {
      const user = await User.findById(v.userId).select('name expoPushToken');
      if (!user?.expoPushToken) continue;

      const title = `💉 Vaccination Reminder`;
      const body = `${v.vaccineName} (Dose ${v.doseNumber}) is scheduled for tomorrow. Please visit your nearest health centre.`;

      await sendPushNotification(user.expoPushToken, title, body, {
        type: 'vaccination_reminder',
        vaccine: v.vaccineName,
      });

      // Log notification in DB
      await Notification.create({
        userId: user._id.toString(),
        title,
        message: body,
        type: 'vaccine',
        isRead: false
      });
    }
    logger.info(`Sent ${vaccinations.length} vaccination reminders.`);
  } catch (error) {
    logger.error('Failed to send vaccination reminders:', error);
  }
}
