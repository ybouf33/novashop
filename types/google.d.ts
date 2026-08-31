interface Window {
  google?: {
    accounts: {
      id: {
        initialize: (config: any) => void;
        prompt: (callback?: (notification: any) => void) => void;
        renderButton: (element: HTMLElement, config: any) => void;
      };
      oauth2: {
        initTokenClient: (config: any) => any;
        initCodeClient: (config: any) => any;
      };
    };
  };
}
