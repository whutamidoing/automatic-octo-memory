import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { NextRequest } from "next/server";
import { postUser } from "@/app/lib/user";

export async function POST(req: NextRequest) {
  try {
    const evt = await verifyWebhook(req);

    // Do something with payload
    // For this guide, log payload to console
    const { id } = evt.data;
    const eventType = evt.type;
    console.log(
      `Received webhook with ID ${id} and event type of ${eventType}`,
    );
    console.log("Webhook payload:", evt.data);

    if (eventType === "user.created") {
      const user = evt.data;
      if (!user.username) {
        throw new Error("User does not have a username");
      }
      await postUser({
        id: user.id,
        userName: user.username || `${user.first_name} ${user.last_name}`,
        email: user.email_addresses[0]?.email_address,
        fName: user.first_name,
        lName: user.last_name,
        profileImg: user.image_url,
      });
    }

    return new Response("Webhook received", { status: 200 });
  } catch (err) {
    console.error("Error verifying webhook:", err);
    return new Response("Error verifying webhook", { status: 400 });
  }
}
