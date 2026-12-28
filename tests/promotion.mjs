// Every editable page, including a reload, starts with the upgrade dialog.
export async function continueEditing(page) {
  const dialog = page.getByRole('dialog', { name: '升级到 WeStudio Pro', exact: true });
  await dialog.getByRole('button', { name: '继续编辑', exact: true }).click();
  await dialog.waitFor({ state: 'hidden' });
}
