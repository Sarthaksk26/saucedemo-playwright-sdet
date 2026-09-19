import { test as setup, expect } from '@playwright/test';
import path from 'path';
import { LoginPage } from '../pages/LoginPage';
import { users } from '../test-data/users';

const authFile = path.join(
    __dirname,
    '../playwright/.auth/user.json'
);

setup('authenticate', async ({page}) =>{

    const loginPage = new LoginPage(page);

    await page.goto('/');

    await loginPage.login(
        users.standard.username,
        users.standard.password
    );

    await expect(
        page.getByTestId('title')
    ).toHaveText('Products');

    await page.context().storageState({
        path:authFile
    });
});