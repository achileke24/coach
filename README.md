# Coach

Persoonlijke web-app voor voeding, kracht en lopen. Alles wat je invult blijft op je telefoon. In deze code staan geen persoonlijke gegevens.

## Op je iPhone zetten
1. GitHub: **Settings > Pages > Deploy from a branch**, kies `main` en `/ (root)`.
2. Open `https://<gebruikersnaam>.github.io/<repository>/` in Safari en kies **Deel > Zet op beginscherm**.
3. Open de app via het nieuwe icoon en vul daar pas je profiel in. Safari en de app op je beginscherm bewaren hun gegevens apart.

## Garmin koppelen
1. App: **Meer > Maak sleutel > Kopieer sleutel**.
2. GitHub: **Settings > Secrets and variables > Actions > New repository secret**. Maak er drie: `COACH_KEY` (de sleutel), `GARMIN_EMAIL` en `GARMIN_PASSWORD`.
3. GitHub: **Actions > Garmin synchroniseren > Run workflow**.
4. Stuurt Garmin je een code? Start de workflow opnieuw en vul de code in.
5. App: **Meer > Nu ophalen**.

Daarna loopt de synchronisatie overdag om de twee uur. Slaap en loopjes staan versleuteld (AES-256-GCM) op de branch `data`.
De koppeling gebruikt de onofficiële bibliotheek `garminconnect`. Garmin kan die op elk moment blokkeren. Zelf invoeren blijft altijd werken.

## Testen
`npm test` en `python tests/test_sync.py` (na `pip install -r sync/requirements.txt`).
