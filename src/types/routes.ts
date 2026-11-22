export const AppRoutePath = {
  HOME: '/',
} as const;

export type AppRoutePath = (typeof AppRoutePath)[keyof typeof AppRoutePath];
