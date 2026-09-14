const settings: HTMLElement = document.querySelector('#settings')!;
const advancedSettings: HTMLElement = document.querySelector('#advanced-settings')!;
const switchSettings: HTMLLinkElement = document.querySelector('#switch-settings')!;

export function switchSettingsMode() {
  const isAdvancedSettings = advancedSettings.style.display === 'flex';

  if (isAdvancedSettings) {
    settings.style.display = 'flex';
    advancedSettings.style.display = 'none';
    switchSettings.textContent = 'Pokročilá nastavení';
  } else {
    settings.style.display = 'none';
    advancedSettings.style.display = 'flex';
    switchSettings.textContent = 'Zpět na základní nastavení';
  }
}
switchSettings.addEventListener('click', function (event) {
  event.preventDefault();
  switchSettingsMode();
});
