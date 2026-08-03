declare namespace NodeJS {
  type Timeout = ReturnType<typeof setInterval>;

  type ProcessEnv = {
    EXPO_PUBLIC_API_URL?: string;
    EXPO_PUBLIC_GOOGLE_MAPS_API_KEY?: string;
    GOOGLE_MAPS_API_KEY?: string;
  };
}

declare const process: {
  env: NodeJS.ProcessEnv;
};
