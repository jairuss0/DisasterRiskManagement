
import { Page, Locator } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

export class LoginPage {
  /** Relative path so the project works inside an XAMPP subfolder. */
  static readonly path = 'login.php';

  readonly identifierInput: Locator;
  readonly passwordInput: Locator;
  readonly passwordToggle: Locator;
  readonly rememberMeCheckbox: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly loginForm: Locator;

  constructor(private readonly page: Page) {
    this.identifierInput = page.locator('#loginIdentifier');
    this.passwordInput = page.locator('#loginPassword');
    this.passwordToggle = page.locator('#togglePassword');
    this.rememberMeCheckbox = page.locator('#rememberMe');
    this.submitButton = page.locator('#loginSubmit');
    this.errorMessage = page.locator('#loginError');
    this.loginForm = page.locator('#loginForm');
  }

  async goto(): Promise<void> {
    await openPage(this.page, LoginPage.path);
  }

  async login(identifier: string, password: string): Promise<void> {
    await this.identifierInput.fill(identifier);
    await this.passwordInput.fill(password);
    await this.submitButton.click();
  }
}


