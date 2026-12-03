import { PRICE_CENTS } from "./config";

export const SITE_URL = (process.env.NEXT_PUBLIC_APP_URL || "https://nicelistfromsanta.com").replace(/\/$/, "");
export const SITE_NAME = "Nice List from Santa";
export const PRICE_USD = (PRICE_CENTS / 100).toFixed(2);

export const DEFAULT_TITLE = "Personalized Video Message from Santa | Nice List from Santa";
export const DEFAULT_DESCRIPTION =
  `A personalized video message from Santa that says your child's name, talks about their year and confirms they're on the Nice List. ` +
  `Add their photo, pick Santa and his voice, and get the video by email in minutes. $${PRICE_USD}, no sign-up.`;

export const KEYWORDS = [
  "personalized video from Santa",
  "personalized Santa video",
  "video message from Santa",
  "Santa video message for kids",
  "Nice List video",
  "Santa Nice List certificate",
  "custom Santa video with name",
  "Santa video with photo",
  "message from Santa Claus",
  "Christmas video for kids",
];
