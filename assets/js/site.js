// Menu, rolagem e formulário (o formulário abre o WhatsApp com a mensagem pronta; não há servidor).
document.addEventListener('DOMContentLoaded', () => {
  const topo = document.getElementById('topo');
  const menu = document.getElementById('menu');
  const hamb = document.querySelector('.hamb');

  const onScroll = () => topo && topo.classList.toggle('rolou', window.scrollY > 8);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  if (hamb && menu) {
    hamb.addEventListener('click', () => {
      const aberto = hamb.getAttribute('aria-expanded') === 'true';
      hamb.setAttribute('aria-expanded', String(!aberto));
      hamb.setAttribute('aria-label', aberto ? 'Abrir menu' : 'Fechar menu');
      menu.classList.toggle('aberto', !aberto);
      document.body.classList.toggle('menu-aberto', !aberto);
    });
    menu.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => {
        hamb.setAttribute('aria-expanded', 'false');
        menu.classList.remove('aberto');
        document.body.classList.remove('menu-aberto');
      })
    );
  }

  document.querySelectorAll('.menu__abre').forEach((b) =>
    b.addEventListener('click', () => {
      const g = b.parentElement;
      const aberto = g.classList.toggle('aberto');
      b.setAttribute('aria-expanded', String(aberto));
    })
  );

  const io = 'IntersectionObserver' in window
    ? new IntersectionObserver((ents) => ents.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('visivel'); io.unobserve(e.target); }
      }), { rootMargin: '0px 0px -8% 0px' })
    : null;
  document.querySelectorAll('.revela').forEach((el) => (io ? io.observe(el) : el.classList.add('visivel')));

  // ---- Captura de contato antes do WhatsApp (envia ao CRM do escritório) ----
  const cfg = window.DFA || {};
  const modal = document.getElementById('lead');
  const leadForm = document.getElementById('lead-form');
  const GUARDA = 'dfa-lead';
  const abertoEm = Date.now();
  let pendente = null;

  const digitos = (v) => String(v || '').replace(/\D/g, '');
  const telValido = (v) => { const d = digitos(v).replace(/^55(?=\d{10,11}$)/, ''); return d.length === 10 || d.length === 11; };
  const lembrado = () => { try { const x = JSON.parse(localStorage.getItem(GUARDA) || 'null'); return x && Date.now() - x.em < 30 * 864e5 ? x : null; } catch { return null; } };
  const lembrar = (nome, telefone) => { try { localStorage.setItem(GUARDA, JSON.stringify({ nome, telefone, em: Date.now() })); } catch {} };

  const pagina = () => (document.title.split('|')[0] || '').trim() || location.pathname;
  function origemDo(el) {
    if (el.closest('.flutua')) return 'Botão flutuante do WhatsApp';
    if (el.closest('.topo')) return 'Menu do topo';
    if (el.closest('.rodape')) return 'Rodapé';
    if (el.closest('.cta')) return 'Faixa “Primeiro contato”';
    if (el.closest('.lado')) return 'Cartão lateral';
    if (el.closest('.urgente')) return 'Aviso de casos urgentes';
    if (el.closest('#form-contato')) return 'Formulário de contato';
    const sec = el.closest('section');
    const t = sec && sec.querySelector('h1, h2');
    return t ? 'Seção “' + t.textContent.trim().slice(0, 60) + '”' : 'Página';
  }

  function enviarAoCrm(dados) {
    if (!cfg.crm) return;
    try {
      fetch(cfg.crm, {
        method: 'POST',
        headers: { 'content-type': 'text/plain;charset=UTF-8' }, // evita preflight de CORS
        body: JSON.stringify({ ...dados, escritorio: cfg.escritorio, pagina: pagina(), url: location.href, referencia: document.referrer || null, tempo_ms: Date.now() - abertoEm }),
        keepalive: true,
        mode: 'cors',
      }).catch(() => {});
    } catch {}
  }

  function abrirWhats(texto) {
    const url = `https://wa.me/${cfg.whats}?text=${encodeURIComponent(texto)}`;
    const w = window.open(url, '_blank', 'noopener');
    if (!w) location.href = url;
  }

  function abrirModal(origem, texto) {
    pendente = { origem, texto };
    modal.classList.add('aberta');
    modal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lead-aberta');
    const salvo = lembrado();
    if (salvo) { leadForm.nome.value = salvo.nome; leadForm.telefone.value = salvo.telefone; }
    setTimeout(() => leadForm.nome.focus(), 60);
  }
  function fecharModal() {
    modal.classList.remove('aberta');
    modal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lead-aberta');
  }

  if (modal && leadForm) {
    document.addEventListener('click', (ev) => {
      const a = ev.target.closest('a[href^="https://wa.me/"]');
      if (!a) return;
      ev.preventDefault();
      const texto = new URL(a.href).searchParams.get('text') || 'Olá, vim pelo site e gostaria de falar sobre o meu caso.';
      abrirModal(origemDo(a), texto);
    });
    modal.querySelector('.lead__fecha').addEventListener('click', fecharModal);
    modal.addEventListener('click', (ev) => { if (ev.target === modal) fecharModal(); });
    document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && modal.classList.contains('aberta')) fecharModal(); });

    leadForm.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const erro = leadForm.querySelector('.lead__erro');
      const nome = leadForm.nome.value.trim();
      const telefone = leadForm.telefone.value.trim();
      if (nome.length < 2) { erro.textContent = 'Informe seu nome.'; leadForm.nome.focus(); return; }
      if (!telValido(telefone)) { erro.textContent = 'Informe um telefone com DDD.'; leadForm.telefone.focus(); return; }
      erro.textContent = '';
      lembrar(nome, telefone);
      enviarAoCrm({ nome, telefone, origem: pendente ? pendente.origem : 'Site', site: leadForm.site.value });
      const resto = (pendente && pendente.texto || '').replace(/^Olá,\s*/i, '');
      const texto = `Olá, meu nome é ${nome}. ${resto.charAt(0).toUpperCase()}${resto.slice(1)}`;
      fecharModal();
      abrirWhats(texto);
    });
  }

  const form = document.getElementById('form-contato');
  if (form) {
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const d = new FormData(form);
      const nome = String(d.get('nome') || '').trim();
      const telefone = String(d.get('telefone') || '').trim();
      if (!telValido(telefone)) { form.telefone.setCustomValidity('Informe um telefone com DDD.'); form.reportValidity(); form.telefone.setCustomValidity(''); return; }
      lembrar(nome, telefone);
      enviarAoCrm({ nome, telefone, origem: 'Formulário de contato', assunto: d.get('area'), mensagem: d.get('mensagem') || null });
      abrirWhats(`Olá, meu nome é ${nome}.\nAssunto: ${d.get('area')}.\n${d.get('mensagem') || ''}`.trim());
    });
  }
});
