# token-sayaci

Claude Code için anlık token sayacı. Sohbet kutusunun hemen üstünde, her model isteği bittiği anda güncellenen bir şerit gösterir:

```
● Bu tur: 12.4k token · 3 istek
Oturum: Girdi 1.203 · Çıktı 8.9k · Önbellek okuma 45.2k · Önbellek yazma 6.1k · Toplam 61.4k · Bağlam: %18 (36.0k/200k) · ~$0.42 (tahmini)
Hak: Haftalık: %34 kullanıldı, %66 kaldı · yenilenme Pzt 12:00 (TR)  |  5 saatlik: %12 kullanıldı, %88 kaldı · yenilenme Çar 18:00 (TR)
```

- **Bu tur**: son mesajınızdan beri harcanan token ve istek sayısı (alt ajanlar dahil).
- **Oturum**: girdi, çıktı, önbellek okuma/yazma ve toplam; bağlam penceresi doluluğu; tahmini maliyet (fatura değildir).
- **Hak**: haftalık ve 5 saatlik kullanım limitinden kullanılan/kalan yüzde ve Türkiye saatiyle yenilenme zamanı (abonelikle kullanımda, ilk yanıttan sonra görünür).
- Durum çubuğunda kısa özet: `Token: 61.4k (↑… ↓…)`.

## Kurulum

Claude Code terminal oturumunda, istem satırına:

```
/plugin install token-sayaci --marketplace macca722/claude-token-sayaci
```

`Add marketplace?` sorusuna `y` deyin, ardından kapsamı (user) Enter ile seçin.

Kabuktan:

```bash
claude plugin install token-sayaci --marketplace macca722/claude-token-sayaci
```

Masaüstü uygulamasında: istem kutusunun yanındaki **+** → **Plugins** → **Add marketplace** ile `macca722/claude-token-sayaci`, sonra **Add plugin**.

Depo gizliyse kurulum yalnızca depoyu okuyabilen ve bilgisayarında github.com için git kimlik bilgisi (SSH anahtarı ya da `gh auth login` + `gh auth setup-git`) bulunan kişilerde çalışır.

## Komutlar

- `/token` — şeridi gizler / geri açar
- `/token sifirla` — sayaçları sıfırlar

## Lisans

MIT
