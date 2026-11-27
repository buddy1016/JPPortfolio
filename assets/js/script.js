// ===== header / menu =====
const header = document.getElementById('header');
const menuBtn = document.getElementById('menu');
const navbar = document.getElementById('navbar');
const scrollTopBtn = document.getElementById('scroll-top');

function closeMenu() {
    menuBtn.classList.remove('open');
    navbar.classList.remove('nav-toggle');
    menuBtn.setAttribute('aria-expanded', 'false');
}

menuBtn.addEventListener('click', function () {
    const open = navbar.classList.toggle('nav-toggle');
    menuBtn.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
});

navbar.querySelectorAll('a').forEach(a => a.addEventListener('click', closeMenu));

function onScroll() {
    const y = window.scrollY;
    header.classList.toggle('scrolled', y > 20);
    scrollTopBtn.classList.toggle('active', y > 60);
}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// ===== scroll spy =====
const navLinks = navbar.querySelectorAll('a[href^="#"]');
const spy = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`));
    });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main section[id]').forEach(s => spy.observe(s));

// ===== reveal on scroll =====
const revealer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealer.unobserve(entry.target);
        }
    });
}, { threshold: 0.12 });

function observeReveal(root = document) {
    root.querySelectorAll('.reveal:not(.is-visible)').forEach((el, i) => {
        // stagger siblings in grids
        el.style.transitionDelay = `${Math.min(i % 6, 5) * 80}ms`;
        revealer.observe(el);
    });
}
observeReveal();

// ===== language (ja / en) =====
const I18N = {
    ja: {
        title: "Portfolio | 技術と制作実績",
        roles: ["Webサイト制作", "Webアプリ開発", "AI活用・業務自動化", "アプリ開発", "ECサイト構築"],
        viewSite: "サイトを見る",
    },
    en: {
        title: "Portfolio | Tech & Works",
        roles: ["websites", "web applications", "AI & automation", "mobile apps", "e-commerce"],
        viewSite: "Visit site",
    },
};
const LANGS = Object.keys(I18N);
const LANG_KEY = 'portfolio-lang';

// the Japanese markup is the source; English lives in data-en / data-en-* attributes
const i18nNodes = [...document.querySelectorAll('[data-en]')].map(el => ({
    el,
    ja: el.tagName === 'META' ? el.content : el.innerHTML,
    en: el.dataset.en,
}));
const i18nAttrs = [];
document.querySelectorAll('*').forEach(el => {
    for (const { name, value } of [...el.attributes]) {
        if (name.startsWith('data-en-')) {
            const attr = name.slice('data-en-'.length);
            i18nAttrs.push({ el, attr, ja: el.getAttribute(attr), en: value });
        }
    }
});

let currentLang = 'ja';
const t = key => I18N[currentLang][key];

function readStoredLang() {
    try { return localStorage.getItem(LANG_KEY); } catch (e) { return null; }
}

function setLang(lang, { save = true } = {}) {
    if (!LANGS.includes(lang)) lang = 'ja';
    currentLang = lang;
    document.documentElement.lang = lang;
    document.title = t('title');

    i18nNodes.forEach(({ el, ja, en }) => {
        const value = lang === 'en' ? en : ja;
        if (el.tagName === 'META') el.content = value;
        else el.innerHTML = value;
    });
    i18nAttrs.forEach(({ el, attr, ja, en }) => el.setAttribute(attr, lang === 'en' ? en : ja));

    document.querySelectorAll('.lang-switch button').forEach(btn =>
        btn.setAttribute('aria-pressed', String(btn.dataset.lang === lang)));

    roleEl.textContent = t('roles')[roleIndex];
    if (projectsData) showProjects(projectsData);
    if (skillsData) showSkills(skillsData);

    if (save) {
        try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* storage unavailable */ }
    }

    document.dispatchEvent(new CustomEvent('site:langchange', { detail: lang }));
}

document.querySelectorAll('.lang-switch button').forEach(btn =>
    btn.addEventListener('click', () => setLang(btn.dataset.lang)));

// ===== rotating role =====
const roleEl = document.querySelector('.role-rotator');
let roleIndex = 0;
setInterval(() => {
    roleEl.classList.add('out');
    setTimeout(() => {
        roleIndex = (roleIndex + 1) % t('roles').length;
        roleEl.textContent = t('roles')[roleIndex];
        roleEl.classList.remove('out');
    }, 400);
}, 2800);


// ===== skills / projects =====
async function fetchData(type = "skills") {
    const response = await fetch(type === "skills" ? "skills.json" : "./projects/projects.json");
    return response.json();
}

// skills.json: [{ id, ja, en, skills: [{ name, icon }] }] — one block per category
const KANJI_NUMS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
let skillsData = null;

function showSkills(groups) {
    skillsData = groups;
    const en = currentLang === 'en';
    const skillsContainer = document.getElementById("skillsContainer");
    skillsContainer.innerHTML = groups.map((group, i) => `
        <section class="skill-group reveal" aria-label="${en ? group.en : group.ja}">
            <h3 class="skill-group-title">
                <span class="skill-group-num" aria-hidden="true">${KANJI_NUMS[i] || i + 1}</span>
                <span>${en ? group.en : group.ja}</span>
                <small>${en ? group.ja : group.en}</small>
            </h3>
            <ul class="skill-list">
                ${group.skills.map(skill => `
                <li class="skill">
                    ${skill.icon
                        ? `<img src="${skill.icon}" alt="" loading="lazy" />`
                        : `<span class="skill-initial" aria-hidden="true">${skill.name.charAt(0)}</span>`}
                    <span>${skill.name}</span>
                </li>`).join("")}
            </ul>
        </section>`).join("");
    observeReveal(skillsContainer);
}

let projectsData = null;

// projects.json lists the newest work first; the top page shows the first 12
const HOME_PROJECTS = 12;

function showProjects(projects) {
    const en = currentLang === 'en';
    const projectsContainer = document.querySelector("#work .work-grid");
    projectsContainer.innerHTML = projects
        .slice(0, HOME_PROJECTS)
        .map((project, i) => {
            const name = (en && project.name_en) || project.name;
            const desc = (en && project.desc_en) || project.desc;
            const view = project.links && project.links.view;
            return `
        <article class="work-card reveal">
            <div class="work-thumb">
                <img draggable="false" src="./assets/images/projects/${encodeURIComponent(project.image)}" alt="${name}" loading="lazy" />
                <span class="work-num">${String(i + 1).padStart(2, "0")}</span>
            </div>
            <h3>${name}</h3>
            <p>${desc}</p>
            ${view ? `<div class="work-links">
                <a href="${view}" target="_blank" rel="noopener"><i class="fas fa-eye"></i>${t('viewSite')}</a>
            </div>` : ''}
        </article>`;
        }).join("");
    observeReveal(projectsContainer);
}

fetchData().then(groups => {
    showSkills(groups);
    const statSkills = document.getElementById('stat-skills');
    if (statSkills) statSkills.textContent = groups.reduce((n, g) => n + g.skills.length, 0);
});
fetchData("projects").then(projects => {
    projectsData = projects;
    showProjects(projects);
    const statProjects = document.getElementById('stat-projects');
    if (statProjects) statProjects.textContent = projects.length;
});

// ?lang=en|ja in the URL wins (shareable links), then the visitor's last choice, then Japanese
const urlLang = new URLSearchParams(location.search).get('lang');
if (LANGS.includes(urlLang)) setLang(urlLang);
else if (LANGS.includes(readStoredLang())) setLang(readStoredLang(), { save: false });

document.getElementById('year').textContent = new Date().getFullYear();
