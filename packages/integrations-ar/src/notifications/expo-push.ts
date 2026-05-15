export async function sendExpoPushNotification(params: {
  expoPushToken: string;
  title: string;
  body: string;
}): Promise<{ accepted: boolean; ticketId: string }> {
  console.log(`Sending push to ${params.expoPushToken}: ${params.title}`);
  return {
    accepted: true,
    ticketId: `expo_${Date.now()}`,
  };
}
