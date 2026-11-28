import { expect, test } from '@playwright/test'

test('all simulator scenarios propagate to the dashboard and alerts', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Home floor plan' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Everything is safe' })).toBeVisible()
  await expect(page.locator('.hero')).toHaveCSS('background-color', 'rgb(221, 240, 227)')
  for (const [label, value, status] of [
    ['Gas Leak', '860 ppm', 'Gas Leak detected'],
    ['High Temp', '38.2 °C', 'High Temp detected'],
    ['High Energy', '1,450 W', 'High Energy detected'],
    ['Normal', '120 ppm', 'Everything is safe'],
  ]) {
    await page.getByRole('link', { name: 'Simulator', exact: true }).last().click()
    await page.getByRole('button', { name: new RegExp(label) }).click()
    await expect(page.getByText(value, { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'View dashboard' }).click()
    await expect(page.getByRole('heading', { name: status })).toBeVisible()
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Alerts' }).click()
  await page.getByRole('button', { name: 'Warning' }).click()
  await expect(page.getByRole('heading', { name: 'High energy usage' }).first()).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Gas level above threshold' })).toHaveCount(0)
})

test('analytics supports all sensors and mobile layout stays within the viewport', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(String(error)))
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()) })
  await page.goto('/#analytics')
  for (const sensor of ['Temperature', 'Humidity', 'Gas Level', 'Energy']) {
    await page.getByRole('button', { name: sensor, exact: true }).click()
    await expect(page.getByRole('img', { name: sensor + ' history chart' })).toBeVisible()
    await expect(page.getByRole('table').getByRole('row')).toHaveCount(9)
    await expect(page.getByText('Last updated')).toBeVisible()
  }
  await page.goto('/#overview')
  await expect(page.getByRole('heading', { name: 'Everything is safe' })).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy()
  await page.screenshot({ path: info.outputPath('overview.png'), fullPage: true })
  expect(errors).toEqual([])
})

test('assistant replies use the current reading and work offline in demo mode', async ({ page, context }) => {
  await page.goto('/#simulator')
  await page.getByRole('button', { name: /Gas Leak/ }).click()
  await page.getByRole('navigation').locator('a[href="#assistant"]').click()
  await page.getByText('Response settings', { exact: true }).click()
  await page.getByRole('button', { name: 'Cloud', exact: true }).click()
  await page.getByRole('button', { name: 'Is the gas level safe?' }).click()
  await expect(page.getByText(/Gas Level is 860 ppm/)).toBeVisible()
  await expect(page.getByText(/Last response · IN CLOUD/)).toBeVisible()
  await context.setOffline(true)
  await expect(page.getByText(/Offline · simulation is available/)).toBeVisible()
  await page.getByRole('button', { name: 'On-device' }).click()
  await page.getByRole('textbox', { name: 'Message' }).fill('humidity')
  await page.getByRole('button', { name: 'Send' }).click()
  await expect(page.getByText(/Humidity is 48 %/)).toBeVisible()
  await expect(page.getByText(/Last response · ON DEVICE/)).toBeVisible()
})

test('the floor plan, room card and climate controls stay in sync', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Rooms', exact: true }).click()
  const floor = page.getByRole('group', { name: 'Interactive floor plan' })
  await expect(floor.getByRole('button')).toHaveCount(7)
  await expect(page.getByRole('button', { name: 'Open Office' })).toBeVisible()
  await floor.getByRole('button', { name: 'Living room, light on' }).click()
  const controls = page.getByRole('region', { name: 'Living room controls' })
  await controls.getByRole('switch', { name: 'Lighting' }).click()
  await expect(floor.getByRole('button', { name: 'Living room, light off' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Open Living room' })).toContainText('Light off')
  await controls.getByRole('button', { name: 'Lower target temperature' }).click()
  await expect(controls.getByText('21°C').first()).toBeVisible()
  await controls.getByRole('combobox', { name: 'Fan speed' }).selectOption('High')
  await expect(controls.getByRole('img', { name: 'Actual and target temperature over time' })).toBeVisible()
  const actual = controls.locator('.climate-current b').first()
  const previous = await actual.innerText()
  await expect(actual).not.toHaveText(previous, { timeout: 6000 })
  await controls.getByRole('switch', { name: 'Air conditioning' }).click()
  await expect(page.getByRole('button', { name: 'Open Living room' })).toContainText('A/C off')
})

test('room scene reflects lighting and room alarms play by default', async ({ page }) => {
  test.setTimeout(50000)
  await page.addInitScript(() => {
    const original = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      const root = document.documentElement
      root.dataset.chimeNotes = String(Number(root.dataset.chimeNotes || 0) + 1)
      return original.apply(this, args)
    }
  })
  await page.goto('/')
  await page.getByRole('link', { name: 'Rooms', exact: true }).click()
  await page.getByRole('button', { name: 'Open Living room' }).click()
  await page.getByRole('button', { name: 'Enter room' }).click()
  const scene = page.getByRole('dialog', { name: 'Living room simulation' })
  await expect(scene).toBeVisible()
  await scene.getByRole('switch', { name: 'Lighting' }).click()
  await expect(scene).toHaveAttribute('data-light', 'false')
  await scene.getByRole('button', { name: 'Back to floor plan' }).click()
  await expect(scene).toBeHidden()
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('button', { name: 'Mute alerts' })).toBeVisible()
  await page.getByRole('navigation').locator('a[href="#simulator"]').click()
  await page.getByRole('button', { name: /Gas Leak/ }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'Gas level above threshold' })).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-chime-notes', '9')
  await page.getByRole('link', { name: 'Open kitchen' }).click()
  await expect(page.getByRole('region', { name: 'Kitchen controls' })).toContainText('Gas level above threshold')
  await expect(page.getByRole('button', { name: /Kitchen, light on, active alert/ })).toHaveAttribute('data-incident', 'true')
  await expect(page.getByRole('region', { name: 'Active room alerts' })).toContainText('Gas level above threshold')
  await page.getByRole('navigation').locator('a[href="#simulator"]').click()
  await page.waitForTimeout(3100)
  await page.getByRole('link', { name: 'Rooms', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Inspect kitchen' })).toBeVisible()
  await expect.poll(async () => Number(await page.locator('html').getAttribute('data-chime-notes'))).toBeGreaterThanOrEqual(18)
  await page.getByRole('navigation').locator('a[href="#simulator"]').click()
  await page.getByRole('button', { name: /Normal/ }).click()
  await page.getByRole('link', { name: 'Rooms', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Kitchen, light on', exact: true })).toHaveAttribute('data-incident', 'false')
})

