// Exercise real browser activation, not synthetic changes to the hidden input.
export async function choosePhoto(page, photo, file) {
  await page.mouse.move(1, 1);
  await photo.hover();
  const mask = page.locator('.photo-replace-mask'); await mask.waitFor();
  const event = page.waitForEvent('filechooser');
  await photo.click(); // The scrim passes the click through to this exact image.
  await (await event).setFiles(file);
}
