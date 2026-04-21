import Keycloak from 'keycloak-js';

export interface KeycloakConfig {
  url: string;
  realm: string;
  clientId: string;
}

class AuthProvider {
  private keycloak: Keycloak | null = null;
  private initialized: boolean = false;
  private refreshPromise: Promise<boolean> | null = null;

  constructor() {}

  async initialize(config: KeycloakConfig): Promise<Keycloak> {
    if (this.initialized && this.keycloak) {
      return this.keycloak;
    }

    this.keycloak = new Keycloak({
      url: config.url,
      realm: config.realm,
      clientId: config.clientId,
    });

    try {
      const authenticated = await this.keycloak.init({
        onLoad: 'check-sso',
        silentCheckSsoRedirectUri: window.location.origin + '/silent-check-sso.html',
        checkLoginIframe: true,
        checkLoginIframeInterval: 5,
      });

      this.initialized = true;

      // Настраиваем периодическое обновление токена
      if (authenticated) {
        this.setupTokenRefresh();
      }

      return this.keycloak;
    } catch (error) {
      console.error('Failed to initialize Keycloak:', error);
      throw error;
    }
  }

  private setupTokenRefresh(): void {
    if (!this.keycloak) return;

    // Обновляем токен за 30 секунд до истечения
    const refreshTime = 30;
    
    setInterval(async () => {
      if (this.keycloak && this.keycloak.token) {
        const expiresIn = this.keycloak.tokenParsed?.exp || 0;
        const now = Date.now() / 1000;
        const timeUntilExpiry = expiresIn - now;

        if (timeUntilExpiry < refreshTime && !this.refreshPromise) {
          await this.refreshToken();
        }
      }
    }, 5000);
  }

  async refreshToken(): Promise<boolean> {
    if (!this.keycloak) {
      throw new Error('Keycloak not initialized');
    }

    // Если уже идет процесс обновления, ждем его завершения
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = this.keycloak
      .updateToken(30)
      .then((refreshed) => {
        if (refreshed) {
          console.log('Token refreshed successfully');
        } else {
          console.log('Token is still valid, no refresh needed');
        }
        return refreshed;
      })
      .catch((error) => {
        console.error('Failed to refresh token:', error);
        // При ошибке обновления пробуем перелогиниться
        this.login();
        return false;
      })
      .finally(() => {
        this.refreshPromise = null;
      });

    return this.refreshPromise;
  }

  async login(): Promise<void> {
    if (!this.keycloak) {
      throw new Error('Keycloak not initialized');
    }
    await this.keycloak.login();
  }

  logout(): void {
    if (!this.keycloak) {
      throw new Error('Keycloak not initialized');
    }
    this.keycloak.logout();
  }

  getToken(): string | undefined {
    if (!this.keycloak) {
      return undefined;
    }
    return this.keycloak.token;
  }

  isAuthenticated(): boolean {
    return !!this.keycloak?.authenticated;
  }

  getKeycloak(): Keycloak | null {
    return this.keycloak;
  }

  getUserName(): string {
    return this.keycloak?.tokenParsed?.preferred_username || '';
  }

  getEmail(): string {
    return this.keycloak?.tokenParsed?.email || '';
  }
}

// Экспортируем единый инстанс провайдера
export const authProvider = new AuthProvider();
export default authProvider;
