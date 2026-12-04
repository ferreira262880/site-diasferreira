# Site — Dias Ferreira Advocacia

- **Dados do escritório** (cidade, telefone, WhatsApp, OAB, endereço, domínio): edite só o `config.json`.
- **Textos**: `src/index.html` (início) e `src/areas/*/index.html` (uma página por área). Cabeçalho, rodapé e faixa de contato ficam em `src/partials/`.
- **Gerar o site**: `node build.mjs` → a pasta `publicar/` é o site pronto (já com `sitemap.xml` e `robots.txt`).
- **Publicar**: `./publicar.sh` gera o site e publica no GitHub Pages (ramo `gh-pages` de `ferreira262880/site-diasferreira`).
- **Depois de publicar**: cadastre o domínio no Google Search Console, envie o `sitemap.xml` e coloque o link do site no Perfil da Empresa no Google.
- **Domínio próprio**: atualize `DOMINIO` no `config.json`, configure o domínio em Settings → Pages do repositório e rode `./publicar.sh`.
