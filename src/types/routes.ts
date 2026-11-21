export const AppRoutePath = {
  HOME: '/',
  ACTIVITY_DETAIL: '/activities/$activityId',
} as const;

export type AppRoutePath = (typeof AppRoutePath)[keyof typeof AppRoutePath];

export interface AppRouterContext {
  onReplayIntro: () => void;
}
