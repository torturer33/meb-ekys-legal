# EKYS Akademi hukuk merkezi — taşınabilir teslimat

Bu klasör tamamen bağımsız bir statik sitedir. Expo uygulamasının kaynaklarına,
Node paketlerine veya bir build sistemine bağlı değildir. `legal-site/`
klasörünün **içeriğini** ayrı bir repoya taşıyabilir ve o reponun yayın kökü
olarak kullanabilirsiniz.

## Taşınacak dosyalar

Yeni repoya `legal-site` klasörünü iç içe kopyalamayın; klasörün içindeki
dosyaları doğrudan repo köküne taşıyın:

```text
index.html
privacy-policy.html
terms-of-service.html
community-rules.html
styles.css
assets/
  ekys-logo.png
  favicon.png
```

`legal-site.test.mjs` ve bu `README.md` yayın için zorunlu değildir; isterseniz
doğrulama ve bakım amacıyla yeni repoda tutabilirsiniz.

## Yerelde önizleme

Bu repoda:

```sh
python -m http.server 8080 --directory legal-site
```

Dosyaları yeni repo köküne taşıdıktan sonra o repoda:

```sh
python -m http.server 8080
```

Kontrol adresleri:

- `http://localhost:8080/index.html`
- `http://localhost:8080/privacy-policy.html`
- `http://localhost:8080/terms-of-service.html`
- `http://localhost:8080/community-rules.html`

## Cloudflare Pages kurulumu

1. Yeni ve ayrı bir GitHub veya GitLab reposu oluşturun.
2. Yukarıdaki statik dosyaları repo köküne koyup `main` dalına gönderin.
3. Cloudflare Dashboard'da **Workers & Pages → Create application → Pages →
   Connect to Git** yolunu açın.
4. Yeni repoyu seçin ve şu ayarları kullanın:
   - Production branch: `main`
   - Framework preset: `None`
   - Build command: `exit 0` veya boş
   - Build output directory: `.`
   - Root directory: boş; repo kökü
5. İlk deploy tamamlandığında verilen `*.pages.dev` adresinde dört sayfayı
   kontrol edin.
6. Pages projesinde **Custom domains → Set up a custom domain** bölümünden
   kullanacağınız subdomain'i ekleyin.
7. DNS doğrulaması ve TLS sertifikası tamamlanmadan uygulama bağlantılarını
   değiştirmeyin.

Cloudflare, framework kullanılmayan statik HTML sitelerinde build komutunun boş
bırakılmasına veya `exit 0` kullanılmasına izin verir. Yayınlanan dizin,
`index.html` dosyasının bulunduğu repo köküdür.

## Nihai URL eşlemeleri

Gerçek subdomain belli olduktan sonra `<YAYIN_ORIJINI>` yerine örneğin
`https://yasal.sizinalanadiniz.com` biçimindeki doğrulanmış HTTPS origin'i
yazın:

- `<YAYIN_ORIJINI>/`
- `<YAYIN_ORIJINI>/privacy-policy.html`
- `<YAYIN_ORIJINI>/terms-of-service.html`
- `<YAYIN_ORIJINI>/community-rules.html`

Bu belgeler belirli bir GitHub Pages adresine bağlı değildir.

## Expo uygulamasında değiştirilecek alanlar

Gerçek subdomain canlı olduktan sonra `app.json` içindeki
`expo.extra.urls` alanlarını değiştirin:

```json
{
  "privacyPolicy": "<YAYIN_ORIJINI>/privacy-policy.html",
  "termsOfService": "<YAYIN_ORIJINI>/terms-of-service.html"
}
```

Mevcut uygulama yapılandırmasındaki aşağıdaki adresler eski veya geçici
hedeftir; yeni Cloudflare subdomain'i kullanılacaksa değiştirilmelidir:

- `https://torturer33.github.io/ekys-legal/privacy-policy.html`
- `https://torturer33.github.io/ekys-legal/terms-of-service.html`

`support` alanını, bu teslimatta bir destek sayfası bulunmadığı için
varsayımla değiştirmeyin.

## RevenueCat Paywall bağlantıları

RevenueCat Dashboard'da Paywall üzerindeki iki bağlantıyı ayrı ayrı ayarlayın:

- Privacy Policy target:
  `<YAYIN_ORIJINI>/privacy-policy.html`
- Terms of Service target:
  `<YAYIN_ORIJINI>/terms-of-service.html`

Paywall'u ancak iki bağlantıyı gerçek cihazda açarak doğruladıktan sonra
yayımlayın.

## Zorunlu yayın kapısı

Uygulama sürümü ancak yeni subdomain üzerindeki dört URL'nin HTTPS ile başarılı
`200` yanıtı verdiği, doğru belge başlıklarını döndürdüğü ve sayfalar arası
bağlantıların çalıştığı doğrulandıktan sonra yayımlanmalıdır. `404`, TLS hatası,
Cloudflare Access engeli veya yanlış yönlendirme bu kapıyı geçmez.

## Yayın öncesi kontrol listesi

- [ ] Subdomain ve Cloudflare Pages custom domain durumu **Active**.
- [ ] Dört HTTPS URL için `200` yanıtı ve doğru içerik kaydedildi.
- [ ] `app.json` privacy/terms URL'leri yeni origin ile güncellendi.
- [ ] RevenueCat Paywall privacy/terms URL'leri yeni origin ile güncellendi.
- [ ] Veri sorumlusu **Serhat Okan** ve iletişim adresi
      **destek@torturer33.com** doğrulandı.
- [ ] Her **provider** (Supabase, RevenueCat, Sentry, Apple, Google) ve fiilî
      hizmet kapsamı doğrulandı.
- [ ] Yurt dışı **transfer** gerçekleri güncel altyapıyla karşılaştırıldı.
- [ ] Belge tarihleri gerçek yayın tarihine göre kontrol edildi.
- [ ] Yetkin Türkiye hukuk danışmanı tarafından **legal review** tamamlandı;
      özellikle resmî KVKK başvuru kanalı incelendi.
- [ ] Bağlantılar gerçek iOS ve Android cihazlarda denendi.

Bu kontrol listesi hukuki tavsiye değildir.
