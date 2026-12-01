
import { type Locator, type Page } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

export class RegisterPage {
  readonly page: Page;
  readonly fullName: Locator;
  readonly email: Locator;
  readonly username: Locator;
  readonly password: Locator;
  readonly confirmPassword: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    this.page = page;
    this.fullName = page.locator('#regFullName');
    this.email = page.locator('#regEmail');
    this.username = page.locator('#regUsername');
    this.password = page.locator('#regPassword');
    this.confirmPassword = page.locator('#regPasswordConfirm');
    this.submitButton = page.locator('#regSubmit');
    this.errorMessage = page.locator('#regError');
    this.successMessage = page.locator('#regSuccess');
  }

  async goto(): Promise<void> {
    await openPage(this.page, 'register.php');
  }

  async fillForm(data: {
    fullName: string;
    email: string;
    username: string;
    password: string;
    confirmPassword?: string;
  }): Promise<void> {
    await this.fullName.fill(data.fullName);
    await this.email.fill(data.email);
    await this.username.fill(data.username);
    await this.password.fill(data.password);
    await this.confirmPassword.fill(data.confirmPassword ?? data.password);
  }

  async submit(): Promise<void> {
    await this.submitButton.click();
  }
}
