// Site de One Technologie : langue, thème, animations au défilement et liens de téléchargement.
(function () {
  var root = document.documentElement;
  var config = window.ONE_SITE || {};
  var store = {
    get: function (key) {
      try {
        return localStorage.getItem(key);
      } catch (e) {
        return null;
      }
    },
    set: function (key, value) {
      try {
        localStorage.setItem(key, value);
      } catch (e) {}
    },
  };

  // ---------- Langue ----------
  // Chaque page existe en français (à la racine) et en anglais (dossier en/) : data-alt-url donne l'adresse de
  // l'autre langue, et le bouton FR / EN y mène. Sans elle (page ouverte hors du site fabriqué), le script traduit
  // la page sur place avec les attributs data-en, comme avant.
  var ATTRS = ['alt', 'aria-label', 'placeholder'];
  var altUrl = root.getAttribute('data-alt-url');
  var lang = altUrl ? (root.lang === 'en' ? 'en' : 'fr') : store.get('one-site.lang') || (/^en\b/i.test(navigator.language || '') ? 'en' : 'fr');
  var french = new Map();
  var TITLES = { fr: document.title, en: root.dataset.titleEn || document.title };

  function applyLanguage() {
    if (!altUrl) translatePage();
    // L'espace client est une autre adresse : le lien lui passe la langue du site.
    document.querySelectorAll('a[data-client-link]').forEach(function (link) {
      link.href = 'https://client.onetechnologie.com/client/?lang=' + lang;
    });
    syncPicks();
    // Le bouton montre la langue vers laquelle on bascule. Les pages de l'Éducation en ont un second
    // dans le pied de page, pour les téléphones.
    document.querySelectorAll('#lang, [data-lang-btn]').forEach(function (button) {
      // La liste de la barre du haut de l'entreprise montre, elle, la langue en cours, et coche son choix.
      if (button.hasAttribute('aria-haspopup')) {
        button.firstElementChild.textContent = lang === 'en' ? 'EN' : 'FR';
        button.setAttribute('aria-label', lang === 'en' ? 'Language: English' : 'Langue : français');
        return;
      }
      button.firstElementChild.textContent = lang === 'en' ? 'FR' : 'EN';
      button.setAttribute('aria-label', lang === 'en' ? 'Passer en français' : 'Switch to English');
    });
    document.querySelectorAll('#lang-list [data-lang]').forEach(function (option) {
      option.setAttribute('aria-selected', String(option.dataset.lang === lang));
    });
    updateDownloads();
    // Pour les textes construits par le script (le formulaire de devis).
    document.dispatchEvent(new Event('one-lang'));
  }

  function translatePage() {
    document.querySelectorAll('[data-en]').forEach(function (el) {
      if (!french.has(el)) french.set(el, el.textContent);
      el.textContent = lang === 'en' ? el.dataset.en : french.get(el);
    });
    ATTRS.forEach(function (name) {
      var key = 'data-en-' + name;
      document.querySelectorAll('[' + key + ']').forEach(function (el) {
        var keep = 'data-fr-' + name;
        if (!el.hasAttribute(keep)) el.setAttribute(keep, el.getAttribute(name) || '');
        el.setAttribute(name, lang === 'en' ? el.getAttribute(key) : el.getAttribute(keep));
      });
    });
    root.lang = lang;
    document.title = TITLES[lang];
  }

  function switchLanguage(next) {
    if (next === lang) return;
    store.set('one-site.lang', next);
    if (altUrl) {
      window.location.href = altUrl + window.location.search + window.location.hash;
      return;
    }
    lang = next;
    applyLanguage();
  }
  document.querySelectorAll('#lang, [data-lang-btn]').forEach(function (button) {
    if (button.hasAttribute('aria-haspopup')) return;
    button.addEventListener('click', function () {
      switchLanguage(lang === 'en' ? 'fr' : 'en');
    });
  });

  // La liste de langue de la barre du haut (pages de l'entreprise) : « Français » et « English », le choix en cours coché.
  // Flèches haut et bas, Entrée ou Espace pour choisir, Échap ou un clic ailleurs pour fermer.
  (function () {
    var button = document.querySelector('#lang[aria-haspopup]');
    var list = document.getElementById('lang-list');
    if (!button || !list) return;
    var options = [].slice.call(list.querySelectorAll('[role="option"]'));
    var active = 0;
    var mark = function (index) {
      active = (index + options.length) % options.length;
      options.forEach(function (option, i) {
        option.classList.toggle('is-active', i === active);
      });
      list.setAttribute('aria-activedescendant', options[active].id);
    };
    var setOpen = function (open, focusButton) {
      if (list.hidden === !open) return;
      list.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      button.parentElement.classList.toggle('open', open);
      if (open) {
        mark(
          Math.max(
            0,
            options.findIndex(function (o) {
              return o.dataset.lang === lang;
            }),
          ),
        );
        list.focus();
      } else if (focusButton) {
        button.focus();
      }
      // La barre du haut ne se replie pas tant que la liste est ouverte : elle réévalue son état.
      document.dispatchEvent(new Event('one-bar-popup'));
    };
    var choose = function (option) {
      setOpen(false, true);
      switchLanguage(option.dataset.lang);
    };
    button.addEventListener('click', function () {
      setOpen(list.hidden);
    });
    button.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setOpen(true);
      }
    });
    options.forEach(function (option, i) {
      option.addEventListener('click', function () {
        choose(option);
      });
      option.addEventListener('mousemove', function () {
        if (active !== i) mark(i);
      });
    });
    list.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') mark(active + 1);
      else if (event.key === 'ArrowUp') mark(active - 1);
      else if (event.key === 'Home') mark(0);
      else if (event.key === 'End') mark(options.length - 1);
      else if (event.key === 'Enter' || event.key === ' ') choose(options[active]);
      else if (event.key === 'Escape') setOpen(false, true);
      else if (event.key === 'Tab') {
        setOpen(false);
        return;
      } else return;
      event.preventDefault();
    });
    document.addEventListener('click', function (event) {
      if (!list.hidden && !button.parentElement.contains(event.target)) setOpen(false);
    });
  })();

  // ---------- Thème clair ou sombre ----------
  document.querySelectorAll('#theme, [data-theme-btn]').forEach(function (button) {
    button.addEventListener('click', function () {
      var dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      store.set('one-site.theme', root.dataset.theme);
    });
  });

  // ---------- Téléchargements : les boutons s'activent quand config.js donne une adresse ----------
  function updateDownloads() {
    [
      ['dl-logiciel', config.installer, true],
      ['dl-application', config.appUrl, false],
    ].forEach(function (item) {
      var link = document.getElementById(item[0]);
      if (!link) return;
      var label = link.querySelector('span');
      var ready = Boolean(item[1]);
      var key = (ready ? 'stateReady' : 'stateSoon') + (lang === 'en' ? 'En' : '');
      label.textContent = label.dataset[key];
      if (ready) {
        // Une adresse du site (l'installateur) part de la racine, même depuis une page anglaise (data-base).
        link.href = /^(https?:)?\/\//.test(item[1]) ? item[1] : (root.getAttribute('data-base') || '') + item[1];
        link.removeAttribute('aria-disabled');
        link.removeAttribute('tabindex');
        if (item[2]) link.setAttribute('download', '');
      } else {
        link.setAttribute('aria-disabled', 'true');
        link.setAttribute('tabindex', '-1');
      }
    });
  }

  applyLanguage();

  // ---------- Animations ----------
  // Sans la classe « js » (retirée par le filet de sécurité du <head> quand le script a trop tardé), la page est déjà
  // affichée telle quelle : rien ne s'anime, comme avec « moins de mouvement ».
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches || !root.classList.contains('js');

  // Couverture : le titre monte, puis le surligneur passe.
  requestAnimationFrame(function () {
    var hero = document.querySelector('.cover, .page-hero');
    if (hero) hero.classList.add('ready');
  });

  // Apparition au défilement, avec un léger décalage entre voisins.
  var reveals = document.querySelectorAll('.reveal');
  if (still || !('IntersectionObserver' in window)) {
    reveals.forEach(function (el) {
      el.classList.add('in');
    });
  } else {
    var seen = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in');
          seen.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    );
    reveals.forEach(function (el) {
      var siblings = Array.prototype.filter.call(el.parentElement.children, function (c) {
        return c.classList.contains('reveal');
      });
      el.style.setProperty('--d', Math.min(siblings.indexOf(el), 4) * 90 + 'ms');
      seen.observe(el);
    });
  }

  // ---------- Textes de l'entreprise : animés la première fois qu'ils apparaissent ----------
  // Les titres sont découpés en mots (.w), qui arrivent l'un après l'autre ; les pastilles et les sous-titres
  // arrivent en fondu. Un changement de langue remet le texte d'un bloc : il s'affiche alors simplement.
  (function () {
    if (still || !('IntersectionObserver' in window) || !document.body.classList.contains('company')) {
      // Les textes ne s'animeront pas : la feuille de style ne les cache plus en attendant.
      root.classList.add('texts-off');
      return;
    }
    var split = function (el) {
      var i = 0;
      var walk = function (node) {
        [].slice.call(node.childNodes).forEach(function (child) {
          if (child.nodeType === 3) {
            // On ne coupe qu'aux espaces ordinaires : « projet ? » (espace insécable) reste d'un seul tenant.
            var parts = child.textContent.split(/([ \t\n\r]+)/);
            var frag = document.createDocumentFragment();
            parts.forEach(function (part) {
              if (!part) return;
              if (/^[ \t\n\r]+$/.test(part)) return frag.appendChild(document.createTextNode(part));
              var word = document.createElement('span');
              word.className = 'w';
              word.style.setProperty('--i', i++);
              word.textContent = part;
              frag.appendChild(word);
            });
            node.replaceChild(frag, child);
          } else if (child.nodeType === 1 && child.tagName !== 'BR') {
            // Un dessin glissé dans le titre (la pastille de l'accueil) arrive comme un mot.
            if (child.getAttribute('aria-hidden') === 'true') {
              child.classList.add('w-el');
              child.style.setProperty('--i', i++);
            } else {
              walk(child);
            }
          }
        });
      };
      walk(el);
      el.classList.add('split');
    };
    var watch = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('in-text');
          watch.unobserve(entry.target);
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.15 },
    );
    [].forEach.call(document.querySelectorAll('main h1, main h2, .end h2, .quote-art-title'), function (el) {
      if (el.closest('.quote-form')) return;
      split(el);
      watch.observe(el);
    });
    [].forEach.call(document.querySelectorAll('main .hero-sub, main .tag'), function (el) {
      el.classList.add('fade-text');
      watch.observe(el);
    });
  })();

  // ---------- Listes de choix : un bouton et un panneau au dessin du site, à la place de la liste du navigateur ----------
  var picks = [].slice.call(document.querySelectorAll('[data-pick]'));
  function syncPicks() {
    (picks || []).forEach(function (pick) {
      var chosen = pick.querySelector('[aria-selected="true"] span');
      if (chosen) pick.querySelector('.pick-value').textContent = chosen.textContent;
    });
  }
  picks.forEach(function (pick) {
    var button = pick.querySelector('.pick-btn');
    var list = pick.querySelector('.pick-list');
    var input = pick.querySelector('input');
    var options = [].slice.call(list.querySelectorAll('[role="option"]'));
    var active = 0;
    function mark(index) {
      active = (index + options.length) % options.length;
      options.forEach(function (option, i) {
        option.classList.toggle('is-active', i === active);
      });
    }
    function setOpen(open) {
      list.hidden = !open;
      pick.classList.toggle('open', open);
      button.setAttribute('aria-expanded', String(open));
      if (open) {
        mark(
          Math.max(
            0,
            options.findIndex(function (o) {
              return o.getAttribute('aria-selected') === 'true';
            }),
          ),
        );
        list.focus();
      }
    }
    function choose(option) {
      options.forEach(function (o) {
        o.setAttribute('aria-selected', String(o === option));
      });
      input.value = option.dataset.value;
      syncPicks();
      setOpen(false);
      button.focus();
    }
    button.addEventListener('click', function () {
      setOpen(list.hidden);
    });
    button.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        setOpen(true);
      }
    });
    options.forEach(function (option, i) {
      option.addEventListener('click', function () {
        choose(option);
      });
      option.addEventListener('mousemove', function () {
        mark(i);
      });
    });
    list.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown') mark(active + 1);
      else if (event.key === 'ArrowUp') mark(active - 1);
      else if (event.key === 'Home') mark(0);
      else if (event.key === 'End') mark(options.length - 1);
      else if (event.key === 'Enter' || event.key === ' ') choose(options[active]);
      else if (event.key === 'Escape') {
        setOpen(false);
        button.focus();
      } else if (event.key === 'Tab') {
        setOpen(false);
        return;
      } else return;
      event.preventDefault();
    });
    document.addEventListener('click', function (event) {
      if (!pick.contains(event.target)) setOpen(false);
    });
  });
  syncPicks();

  // « Haut de page » : la barre du haut reste collée à l'écran, un simple lien vers elle ne remonterait donc pas la page.
  [].forEach.call(document.querySelectorAll('.top-link'), function (link) {
    link.addEventListener('click', function (event) {
      event.preventDefault();
      var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' });
    });
  });

  // Menu de l'entreprise : le bouton ouvre le panneau, Échap ou un clic ailleurs le referme.
  // Les pages de One Technologie Éducation n'ont pas de menu.
  var menu = document.getElementById('menu');
  var burger = document.getElementById('burger');
  if (menu && burger) {
    var setMenu = function (open) {
      menu.classList.toggle('open', open);
      burger.setAttribute('aria-expanded', String(open));
    };
    burger.addEventListener('click', function (event) {
      event.stopPropagation();
      setMenu(!menu.classList.contains('open'));
    });
    document.addEventListener('click', function (event) {
      if (!menu.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') setMenu(false);
    });
  }

  // ---------- Réalisations : les filtres n'affichent que la catégorie choisie ----------
  var filters = document.querySelector('[data-filters]');
  if (filters) {
    var works = [].slice.call(document.querySelectorAll('[data-works] > *'));
    var empty = document.querySelector('[data-works-empty]');
    filters.addEventListener('click', function (event) {
      var button = event.target.closest('[data-filter]');
      if (!button) return;
      var wanted = button.dataset.filter;
      [].forEach.call(filters.querySelectorAll('[data-filter]'), function (b) {
        b.setAttribute('aria-pressed', String(b === button));
      });
      var shown = 0;
      works.forEach(function (work) {
        var match = wanted === 'tout' || (' ' + work.dataset.cats + ' ').indexOf(' ' + wanted + ' ') >= 0;
        work.hidden = !match;
        if (match) {
          shown++;
          work.classList.add('in');
        }
      });
      if (empty) {
        empty.hidden = shown > 0;
        if (!empty.hidden) empty.classList.add('in');
      }
    });
  }

  // ---------- Demande de devis en carte de verre (« devis-verre ») ----------
  // Quatre étapes dans une carte : le projet (plusieurs choix possibles), le budget et le délai, quelques mots, les
  // coordonnées ; le récapitulatif de droite se remplit au fil des réponses. L'envoi part au serveur (quoteUrl), qui la
  // garde et la transmet par e-mail. Le serveur n'accepte qu'un type de projet : le premier coché part comme « service »,
  // et la liste complète ouvre le message.
  var form = document.getElementById('devis');
  if (form && form.classList.contains('qd-card')) (function () {
    var STEPS = 4;
    var step = 1;
    var steps = [].slice.call(form.querySelectorAll('.qd-step'));
    var bars = [].slice.call(form.querySelectorAll('[data-bar]'));
    var error = document.getElementById('form-error');
    var fallback = document.getElementById('form-fallback');
    var back = document.getElementById('devis-retour');
    var next = document.getElementById('devis-suivant');
    var nextLabel = form.querySelector('[data-step-next]');
    var message = form.querySelector('textarea[name="message"]');
    var messageCount = document.getElementById('message-count');
    var word = function (key) {
      return document.querySelector('.qd-texts [data-t="' + key + '"]').textContent;
    };
    var t = function (fr, english) {
      return lang === 'en' ? english : fr;
    };

    // Arrivée depuis un service (« Demander un devis pour un site web ») : il est déjà coché.
    var wanted = (new URLSearchParams(location.search).get('service') || '').replace(/[^a-z-]/g, '');
    var wantedBox = wanted && form.querySelector('input[name="service"][value="' + wanted + '"]');
    if (wantedBox) wantedBox.checked = true;

    var services = function () {
      return [].slice.call(form.querySelectorAll('input[name="service"]:checked')).map(function (box) {
        return box.value;
      });
    };
    var field = function (name) {
      var el = form.querySelector('[name="' + name + '"]:checked') || form.querySelector('[name="' + name + '"]:not([type="radio"])');
      return el ? String(el.value || '').trim() : '';
    };
    var labelOf = function (name, value) {
      var input = form.querySelector('input[name="' + name + '"][value="' + value + '"]');
      var span = input && input.parentElement.querySelector('span');
      return span ? span.textContent : value;
    };
    var serviceText = function () {
      return services()
        .map(function (v) {
          return labelOf('service', v);
        })
        .join(', ');
    };
    var contactText = function () {
      return [field('name'), field('phone'), field('email')].filter(Boolean).join(' · ');
    };
    var showError = function (text) {
      error.textContent = text;
      error.hidden = !text;
    };

    // Le récapitulatif : les projets cochés tout de suite, le reste une fois l'étape passée.
    var summary = function () {
      var values = {
        service: serviceText(),
        budget: step > 2 ? labelOf('budget', field('budget')) : '',
        deadline: step > 2 ? labelOf('deadline', field('deadline')) : '',
        message: step > 3 ? field('message') : '',
        contact: contactText(),
      };
      [].forEach.call(document.querySelectorAll('[data-sum]'), function (dd) {
        var value = values[dd.dataset.sum];
        dd.textContent = value || '…';
        dd.classList.toggle('todo', !value);
      });
    };
    var countMessage = function () {
      var n = message.value.trim().length;
      messageCount.textContent = n < 10 ? word('more') : n + ' ' + word('chars');
    };
    message.addEventListener('input', countMessage);
    form.addEventListener('input', function () {
      showError('');
      summary();
    });
    form.addEventListener('change', summary);

    var problemAt = function (n) {
      if (n === 1 && !services().length) return t('Choisissez au moins un projet.', 'Choose at least one project.');
      if (n === 3 && field('message').length < 10) return t('Décrivez votre projet en quelques mots.', 'Describe your project in a few words.');
      if (n === 4) {
        if (!field('name')) return t('Indiquez votre nom ou celui de votre entreprise.', 'Please enter your name or your company’s name.');
        if (!field('phone') && !field('email')) return t('Laissez-nous un téléphone ou une adresse e-mail pour vous répondre.', 'Leave us a phone number or an e-mail address so we can answer you.');
        if (field('email') && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(field('email'))) return t('Cette adresse e-mail ne semble pas complète.', 'This e-mail address does not look complete.');
      }
      return '';
    };

    var show = function (n, focus) {
      step = n;
      steps.forEach(function (fieldset, i) {
        var on = i + 1 === n;
        fieldset.hidden = !on;
        fieldset.classList.toggle('enter', on);
      });
      bars.forEach(function (bar, i) {
        bar.classList.toggle('done', i + 1 < n);
        bar.classList.toggle('on', i + 1 === n);
      });
      back.style.visibility = n === 1 ? 'hidden' : '';
      nextLabel.textContent = n === STEPS ? word('send') : word('continue');
      showError('');
      countMessage();
      summary();
      if (focus) steps[n - 1].querySelector('h1, h2').focus({ preventScroll: true });
    };
    back.addEventListener('click', function () {
      if (step > 1) show(step - 1, true);
    });

    var fullMessage = function () {
      var chosen = services().length > 1 ? word('chosen') + serviceText() + '\n\n' : '';
      return chosen + field('message');
    };
    var messageText = function () {
      var lines = [t('Bonjour One Technologie,', 'Hello One Technologie,'), '', t('Demande de devis : ', 'Quote request: ') + serviceText(), t('Nom : ', 'Name: ') + field('name')];
      if (field('phone')) lines.push(t('Téléphone : ', 'Phone: ') + field('phone'));
      if (field('email')) lines.push('E-mail : ' + field('email'));
      lines.push(t('Budget : ', 'Budget: ') + labelOf('budget', field('budget')), t('Délai : ', 'Deadline: ') + labelOf('deadline', field('deadline')), '', field('message'));
      return lines.join('\n');
    };
    [].forEach.call(form.querySelectorAll('[data-send]'), function (button) {
      button.addEventListener('click', function () {
        var text = encodeURIComponent(messageText());
        if (button.dataset.send === 'email') {
          window.location.href = 'mailto:' + config.email + '?subject=' + encodeURIComponent(t('Demande de devis — ', 'Quote request — ') + field('name')) + '&body=' + text;
        } else {
          window.open('https://wa.me/' + config.whatsapp + '?text=' + text, '_blank', 'noopener');
        }
      });
    });

    // « Continuer » (ou Entrée dans un champ) passe à l'étape suivante ; à la dernière, la demande part.
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var problem = problemAt(step);
      if (problem) return showError(problem);
      if (step < STEPS) return show(step + 1, true);
      showError('');
      fallback.hidden = true;
      next.disabled = true;
      next.classList.add('busy');
      var payload = {
        name: field('name'),
        phone: field('phone'),
        email: field('email'),
        service: services()[0],
        budget: field('budget') || 'a-discuter',
        deadline: field('deadline') || 'souple',
        message: fullMessage(),
        website: field('website'),
        lang: lang,
      };
      fetch(config.quoteUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) })
        .then(function (response) {
          if (response.ok) return null;
          return response
            .json()
            .catch(function () {
              return {};
            })
            .then(function (body) {
              throw new Error((lang === 'fr' && body && body.error) || t('Votre demande n’a pas pu partir.', 'Your request could not be sent.'));
            });
        })
        .then(function () {
          steps.forEach(function (fieldset) {
            fieldset.hidden = true;
          });
          bars.forEach(function (bar) {
            bar.classList.add('done');
            bar.classList.remove('on');
          });
          form.querySelector('.qd-foot').hidden = true;
          step = STEPS + 1;
          summary();
          var done = document.getElementById('form-done');
          done.hidden = false;
          done.focus();
        })
        .catch(function (failure) {
          var offline = failure instanceof TypeError;
          showError(offline ? t('Votre demande n’a pas pu partir : vérifiez votre connexion internet, puis réessayez.', 'Your request could not be sent: check your internet connection, then try again.') : failure.message);
          fallback.hidden = false;
        })
        .then(function () {
          next.disabled = false;
          next.classList.remove('busy');
        });
    });

    show(1, false);
  })();

  // ---------- Éducation : demande de démonstration (une page) et devis d'un site d'école (fenêtre en trois étapes) ----------
  // Les deux partent au même serveur que le devis (quoteUrl), qui les transmet par e-mail à One Technologie : les réponses
  // sont rassemblées en un message, question par question (attribut data-q).
  // Les fenêtres : un bouton data-open-dialog="<id>" ouvre la fenêtre, data-close-dialog la ferme.
  // Un clic à côté ne ferme pas une fenêtre (demandé le 9 novembre 2026) : sa croix, ses boutons ou la touche Échap.
  [].forEach.call(document.querySelectorAll('[data-open-dialog]'), function (button) {
    button.addEventListener('click', function () {
      var dialog = document.getElementById(button.dataset.openDialog);
      if (dialog && dialog.showModal) dialog.showModal();
    });
  });
  [].forEach.call(document.querySelectorAll('dialog'), function (dialog) {
    [].forEach.call(dialog.querySelectorAll('[data-close-dialog]'), function (button) {
      button.addEventListener('click', function () {
        dialog.close();
      });
    });
  });

  [].forEach.call(document.querySelectorAll('form[data-edu-form]'), function (form) {
    (function () {
      var kind = form.dataset.eduForm;
      var steps = [].slice.call(form.querySelectorAll('.edu-step'));
      var bar = [].slice.call(form.querySelectorAll('.edu-steps-bar li'));
      var step = 1;
      var error = form.querySelector('[data-edu-error]');
      var fallback = form.querySelector('[data-edu-fallback]');
      var back = form.querySelector('[data-edu-back]');
      var next = form.querySelector('[data-edu-next]');
      var body = form.querySelector('.form-body');
      var done = form.querySelector('[data-edu-done]');
      var t = function (fr, english) {
        return lang === 'en' ? english : fr;
      };
      var field = function (name) {
        var input = form.querySelector('[name="' + name + '"]');
        return input ? input.value.trim() : '';
      };
      var showError = function (text) {
        error.textContent = text;
        error.hidden = !text;
      };

      // Ce qu'il manque dans une partie du formulaire (toute la page, ou l'étape affichée).
      var problemIn = function (zone) {
        var missing = [].filter.call(zone.querySelectorAll('input[required], textarea[required]'), function (input) {
          return !input.value.trim();
        })[0];
        if (missing) {
          missing.focus();
          return t('Remplissez les champs marqués d’un astérisque.', 'Please fill in the fields marked with an asterisk.');
        }
        var group = [].filter.call(zone.querySelectorAll('[data-required]'), function (g) {
          return !g.querySelector('input:checked');
        })[0];
        if (group) return t('Choisissez une réponse à chaque question marquée d’un astérisque.', 'Please choose an answer to each question marked with an asterisk.');
        if (zone.querySelector('[name="phone"]')) {
          var email = field('email');
          if (!field('phone') && !email) return t('Laissez-nous un téléphone ou une adresse e-mail pour vous répondre.', 'Leave us a phone number or an e-mail address so we can answer you.');
          if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return t('Cette adresse e-mail ne semble pas complète.', 'This e-mail address does not look complete.');
        }
        return '';
      };

      // Les réponses, une ligne par question, dans l'ordre du formulaire.
      var summary = function () {
        var lines = [form.dataset.subject, ''];
        [].forEach.call(form.querySelectorAll('[data-q]'), function (q) {
          var answer;
          var choices = q.querySelectorAll('input[type="checkbox"], input[type="radio"]');
          if (choices.length) {
            answer = [].filter
              .call(choices, function (input) {
                return input.checked;
              })
              .map(function (input) {
                return input.parentElement.querySelector('span').textContent.trim();
              })
              .join(', ');
          } else {
            var input = q.querySelector('input, textarea');
            answer = input ? input.value.trim() : '';
          }
          if (answer) lines.push(q.dataset.q + ' : ' + answer);
        });
        return lines.join('\n');
      };
      var payload = function () {
        var deadline = form.querySelector('input[name="deadline"]:checked');
        return {
          kind: kind,
          service: 'education',
          budget: 'a-discuter',
          deadline: deadline ? deadline.value : 'souple',
          name: (field('person') + ' — ' + field('school')).slice(0, 120),
          phone: field('phone'),
          email: field('email'),
          message: summary().slice(0, 4000),
          website: field('website'),
          lang: lang,
        };
      };

      var labels = function () {
        if (!next) return;
        var last = step >= steps.length;
        next.textContent =
          kind === 'demonstration' ? t('Demander ma démonstration', 'Request my demo') : last ? t('Envoyer ma demande', 'Send my request') : t('Continuer', 'Continue');
      };
      document.addEventListener('one-lang', labels);
      var show = function (n) {
        step = n;
        steps.forEach(function (fieldset, i) {
          var on = i + 1 === n;
          fieldset.hidden = !on;
          fieldset.classList.toggle('enter', on);
        });
        bar.forEach(function (item, i) {
          item.classList.toggle('done', i + 1 < n);
          item.classList.toggle('on', i + 1 === n);
        });
        if (back) back.hidden = n <= 1;
        var scroller = form.querySelector('.edu-dialog-body');
        if (scroller) scroller.scrollTop = 0;
        labels();
        showError('');
      };
      if (back)
        back.addEventListener('click', function () {
          show(step - 1);
        });
      // Un choix fait disparaître le message d'erreur de sa question.
      form.addEventListener('change', function () {
        if (!error.hidden) showError('');
      });

      // Le même message, prêt à partir par WhatsApp ou par e-mail, si l'envoi direct échoue.
      var contactText = function () {
        var v = payload();
        var lines = [t('Bonjour One Technologie,', 'Hello One Technologie,'), '', v.message, ''];
        lines.push(t('Nom : ', 'Name: ') + field('person'));
        if (v.phone) lines.push(t('Téléphone : ', 'Phone: ') + v.phone);
        if (v.email) lines.push('E-mail : ' + v.email);
        return lines.join('\n');
      };
      [].forEach.call(form.querySelectorAll('[data-send]'), function (button) {
        button.addEventListener('click', function () {
          var text = encodeURIComponent(contactText());
          if (button.dataset.send === 'email') {
            window.location.href = 'mailto:' + config.email + '?subject=' + encodeURIComponent(form.dataset.subject) + '&body=' + text;
          } else {
            window.open('https://wa.me/' + config.whatsapp + '?text=' + text, '_blank', 'noopener');
          }
        });
      });

      form.addEventListener('submit', function (event) {
        event.preventDefault();
        var zone = steps.length ? steps[step - 1] : form;
        var problem = problemIn(zone);
        if (problem) return showError(problem);
        if (steps.length && step < steps.length) return show(step + 1);
        showError('');
        fallback.hidden = true;
        next.disabled = true;
        fetch(config.quoteUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload()) })
          .then(function (response) {
            if (response.ok) return null;
            return response
              .json()
              .catch(function () {
                return {};
              })
              .then(function (answer) {
                throw new Error((lang === 'fr' && answer && answer.error) || t('Votre demande n’a pas pu partir.', 'Your request could not be sent.'));
              });
          })
          .then(function () {
            body.hidden = true;
            done.hidden = false;
            done.focus();
            if (!form.closest('dialog')) form.scrollIntoView({ behavior: 'smooth', block: 'start' });
          })
          .catch(function (problem) {
            var offline = problem instanceof TypeError;
            showError(offline ? t('Votre demande n’a pas pu partir : vérifiez votre connexion internet, puis réessayez.', 'Your request could not be sent: check your internet connection, then try again.') : problem.message);
            fallback.hidden = false;
          })
          .then(function () {
            next.disabled = false;
          });
      });

      if (steps.length) show(1);
      else labels();
    })();
  });

  // ---------- Témoignages (page Réalisations) : ceux publiés, et la fenêtre pour en envoyer un ----------
  // Un témoignage envoyé est gardé sur le serveur ; il n'apparaît ici qu'après validation dans l'Espace One Technologie.
  (function () {
    var section = document.querySelector('[data-testimonials]');
    if (!section || !config.testimonialsUrl) return;
    var t = function (fr, english) {
      return lang === 'en' ? english : fr;
    };
    var stage = section.querySelector('[data-testi-stage]');
    var faces = section.querySelector('[data-testi-faces]');
    var card = section.querySelector('[data-testi-card]');
    var empty = section.querySelector('[data-testi-empty]');
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg>';
    var initials = function (name) {
      return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(function (part) {
          return part.charAt(0).toUpperCase();
        })
        .join('');
    };
    // Une photo n'est acceptée que si c'est une image écrite en texte (data:image/…) : jamais une adresse extérieure.
    var safePhoto = function (photo) {
      return typeof photo === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(photo) ? photo : null;
    };
    var avatar = function (item) {
      var box = document.createElement('span');
      box.className = 'testi-face-img';
      var photo = safePhoto(item.photo);
      if (photo) {
        var img = document.createElement('img');
        img.src = photo;
        img.alt = '';
        box.appendChild(img);
      } else {
        box.textContent = initials(item.name);
      }
      return box;
    };

    var items = [];
    var current = 0;
    var show = function (index) {
      current = index;
      [].forEach.call(faces.children, function (button, i) {
        button.setAttribute('aria-selected', String(i === index));
        button.tabIndex = i === index ? 0 : -1;
      });
      var item = items[index];
      card.textContent = '';
      var stars = document.createElement('p');
      stars.className = 'testi-card-stars';
      stars.setAttribute('aria-label', t('Note : ' + item.rating + ' sur 5', 'Rating: ' + item.rating + ' out of 5'));
      for (var n = 1; n <= 5; n++) {
        var star = document.createElement('span');
        star.innerHTML = STAR;
        if (n <= item.rating) star.className = 'on';
        stars.appendChild(star);
      }
      var quote = document.createElement('blockquote');
      quote.textContent = '« ' + item.text + ' »';
      var who = document.createElement('figcaption');
      who.appendChild(avatar(item));
      var name = document.createElement('b');
      name.textContent = item.name;
      who.appendChild(name);
      if (item.role) {
        var role = document.createElement('span');
        role.textContent = item.role;
        who.appendChild(role);
      }
      card.appendChild(stars);
      card.appendChild(quote);
      card.appendChild(who);
      card.classList.remove('enter');
      void card.offsetWidth;
      card.classList.add('enter');
    };
    var render = function (list) {
      items = list.filter(function (item) {
        return item && typeof item.name === 'string' && typeof item.text === 'string';
      });
      if (!items.length) return;
      faces.textContent = '';
      items.forEach(function (item, i) {
        var button = document.createElement('button');
        button.type = 'button';
        button.setAttribute('role', 'tab');
        button.className = 'testi-face';
        button.setAttribute('aria-label', item.name);
        button.appendChild(avatar(item));
        button.addEventListener('click', function () {
          show(i);
        });
        button.addEventListener('keydown', function (event) {
          var next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1 }[event.key];
          if (next === undefined) return;
          event.preventDefault();
          var target = (next + items.length) % items.length;
          show(target);
          faces.children[target].focus();
        });
        faces.appendChild(button);
      });
      stage.hidden = false;
      empty.hidden = true;
      show(0);
    };
    // Les témoignages, puis les avis écrits laissés avec une note sur un projet ou un service (titrés « Avis sur … »),
    // du plus récent au plus ancien. Sans connexion au serveur, la section garde son message d'attente.
    var getList = function (url) {
      if (!url) return Promise.resolve([]);
      return fetch(url)
        .then(function (response) {
          return response.ok ? response.json() : [];
        })
        .catch(function () {
          return [];
        });
    };
    var rateNames = {};
    try {
      rateNames = JSON.parse(section.getAttribute('data-rate-names') || '{}');
    } catch (e) {
      rateNames = {};
    }
    Promise.all([getList(config.testimonialsUrl), getList(config.ratingsUrl)]).then(function (lists) {
      var all = Array.isArray(lists[0]) ? lists[0].slice() : [];
      (Array.isArray(lists[1]) ? lists[1] : []).forEach(function (summary) {
        var names = summary && rateNames[summary.target];
        if (!names || !Array.isArray(summary.reviews)) return;
        summary.reviews.forEach(function (review) {
          if (!review || !review.text) return;
          all.push({ name: review.name, rating: review.rating, text: review.text, createdAt: review.createdAt, role: t('Avis sur « ' + names[0] + ' »', 'Review of “' + names[1] + '”') });
        });
      });
      all.sort(function (a, b) {
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });
      render(all);
    });

    // ----- La fenêtre « Ajouter un témoignage » -----
    var dialog = document.querySelector('[data-testi-dialog]');
    var form = dialog.querySelector('[data-testi-form]');
    var body = dialog.querySelector('[data-testi-body]');
    var done = dialog.querySelector('[data-testi-done]');
    var error = dialog.querySelector('[data-testi-error]');
    var send = dialog.querySelector('[data-testi-send]');
    var file = dialog.querySelector('[data-testi-file]');
    var preview = dialog.querySelector('[data-testi-preview]');
    var removePhoto = dialog.querySelector('[data-testi-photo-remove]');
    var starsRow = dialog.querySelector('.testi-stars-row');
    // Deux étapes : 1. vous (photo, nom, fonction), 2. votre avis (note, texte, accord), puis l'envoi.
    var step = 1;
    var stepBoxes = [].slice.call(dialog.querySelectorAll('[data-testi-step]'));
    var stepBars = [].slice.call(dialog.querySelectorAll('.testi-bar li'));
    var count = dialog.querySelector('[data-testi-count]');
    var back = dialog.querySelector('[data-testi-back]');
    var cancel = dialog.querySelector('[data-testi-cancel]');
    var sendLabel = dialog.querySelector('[data-testi-send-label]');
    var sendMore = dialog.querySelector('[data-testi-send-more]');
    var stepLabels = function () {
      count.textContent = t('Étape ' + step + ' sur 2', 'Step ' + step + ' of 2');
      // « Envoyer mon témoignage » : la fin du libellé se cache sur les petits écrans.
      sendLabel.textContent = step === 1 ? t('Continuer', 'Continue') : t('Envoyer', 'Send');
      sendMore.textContent = step === 1 ? '' : t(' mon témoignage', ' my testimonial');
    };
    var showStep = function (n) {
      step = n;
      stepBoxes.forEach(function (box) {
        box.hidden = Number(box.dataset.testiStep) !== n;
      });
      stepBars.forEach(function (bar, i) {
        bar.classList.toggle('on', i + 1 === n);
        bar.classList.toggle('done', i + 1 < n);
      });
      back.hidden = n === 1;
      cancel.hidden = n !== 1;
      stepLabels();
      body.scrollTop = 0;
      dialog.scrollTop = 0;
    };
    document.addEventListener('one-lang', stepLabels);
    back.addEventListener('click', function () {
      showError('');
      showStep(1);
    });
    var cameraIcon = preview.innerHTML;
    var photo = null;
    var showError = function (text) {
      error.textContent = text;
      error.hidden = !text;
    };
    var paintStars = function (value) {
      starsRow.dataset.value = String(value);
    };
    var checkedRating = function () {
      var checked = form.querySelector('input[name="rating"]:checked');
      return checked ? Number(checked.value) : 0;
    };
    paintStars(checkedRating());
    [].forEach.call(starsRow.querySelectorAll('input'), function (input) {
      input.addEventListener('change', function () {
        paintStars(checkedRating());
      });
    });
    [].forEach.call(starsRow.querySelectorAll('label'), function (label, i) {
      label.addEventListener('mouseenter', function () {
        paintStars(i + 1);
      });
    });
    starsRow.addEventListener('mouseleave', function () {
      paintStars(checkedRating());
    });

    var open = function () {
      body.hidden = false;
      done.hidden = true;
      showError('');
      showStep(1);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
      form.querySelector('input[name="name"]').focus();
    };
    var close = function () {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    };
    [].forEach.call(document.querySelectorAll('[data-testi-open]'), function (button) {
      button.addEventListener('click', open);
    });
    [].forEach.call(dialog.querySelectorAll('[data-testi-close]'), function (button) {
      button.addEventListener('click', close);
    });

    // Lien reçu depuis l'espace client (?temoignage=1&nom=…) : la fenêtre s'ouvre, le nom est déjà rempli (texte seulement).
    try {
      var asked = new URLSearchParams(location.search);
      if (asked.get('temoignage') === '1') {
        open();
        var givenName = (asked.get('nom') || '').trim().slice(0, 80);
        if (givenName) form.querySelector('input[name="name"]').value = givenName;
      }
    } catch (e) {
      /* navigateur sans URLSearchParams : la fenêtre s'ouvre par son bouton */
    }

    // La photo : recadrée au centre en carré de 200 px, puis écrite en texte (JPEG), avant l'envoi.
    var setPhoto = function (value) {
      photo = value;
      preview.innerHTML = value ? '<img src="' + value + '" alt="">' : cameraIcon;
      removePhoto.hidden = !value;
    };
    file.addEventListener('change', function () {
      var chosen = file.files && file.files[0];
      file.value = '';
      if (!chosen) return;
      if (!/^image\//.test(chosen.type || 'image/')) return showError(t('Ce fichier n’est pas une image.', 'This file is not an image.'));
      var url = URL.createObjectURL(chosen);
      var img = new Image();
      img.onload = function () {
        var side = Math.min(img.naturalWidth, img.naturalHeight);
        var canvas = document.createElement('canvas');
        canvas.width = 200;
        canvas.height = 200;
        canvas.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 200, 200);
        URL.revokeObjectURL(url);
        showError('');
        setPhoto(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        showError(t('Cette image ne peut pas être lue. Essayez une autre photo.', 'This image cannot be read. Try another photo.'));
      };
      img.src = url;
    });
    removePhoto.addEventListener('click', function () {
      setPhoto(null);
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var v = {
        name: String(data.get('name') || '').trim(),
        role: String(data.get('role') || '').trim(),
        text: String(data.get('text') || '').trim(),
        rating: checkedRating(),
        photo: photo,
        consent: data.get('consent') === 'on',
        website: String(data.get('website') || ''),
        lang: lang,
      };
      if (!v.name) {
        showStep(1);
        return showError(t('Indiquez votre nom.', 'Please enter your name.'));
      }
      if (step === 1) {
        showError('');
        showStep(2);
        return;
      }
      if (!v.rating) return showError(t('Choisissez une note.', 'Choose a rating.'));
      if (v.text.length < 20) return showError(t('Écrivez quelques mots de plus (20 caractères au moins).', 'Write a few more words (at least 20 characters).'));
      if (!v.consent) return showError(t('Cochez la case pour accepter la publication.', 'Tick the box to accept publication.'));
      showError('');
      send.disabled = true;
      send.classList.add('busy');
      fetch(config.testimonialsUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) })
        .then(function (response) {
          if (response.ok) return null;
          return response
            .json()
            .catch(function () {
              return {};
            })
            .then(function (answer) {
              throw new Error((lang === 'fr' && answer && answer.error) || t('Votre témoignage n’a pas pu partir. Réessayez dans quelques instants.', 'Your testimonial could not be sent. Try again in a moment.'));
            });
        })
        .then(function () {
          form.reset();
          setPhoto(null);
          paintStars(checkedRating());
          body.hidden = true;
          done.hidden = false;
          done.focus();
        })
        .catch(function (problem) {
          showError(problem instanceof TypeError ? t('Pas de connexion internet. Vérifiez votre réseau, puis réessayez.', 'No internet connection. Check your network, then try again.') : problem.message);
        })
        .then(function () {
          send.disabled = false;
          send.classList.remove('busy');
        });
    });
  })();

  // ---------- Les chiffres de l'accueil : ils comptent jusqu'à leur valeur quand ils apparaissent ----------
  (function () {
    var counters = [].slice.call(document.querySelectorAll('[data-count]'));
    if (!counters.length || still || !('IntersectionObserver' in window)) return;
    var run = function (el) {
      var to = Number(el.dataset.count);
      var from = Number(el.dataset.from || 0);
      var start = null;
      var step = function (time) {
        if (start === null) start = time;
        var t = Math.min((time - start) / 1600, 1);
        var eased = 1 - Math.pow(1 - t, 3);
        el.textContent = String(Math.round(from + (to - from) * eased));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };
    counters.forEach(function (el) {
      el.textContent = el.dataset.from || '0';
    });
    var watch = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          watch.unobserve(entry.target);
          run(entry.target);
        });
      },
      { threshold: 0.6 },
    );
    counters.forEach(function (el) {
      watch.observe(el);
    });
  })();

  // ---------- Accueil : l'éventail des réalisations s'ouvre seul sur un écran tactile (pas de survol) ----------
  (function () {
    var fan = document.querySelector('[data-fan]');
    if (!fan || !window.matchMedia('(hover: none)').matches || !('IntersectionObserver' in window)) return;
    var watch = new IntersectionObserver(
      function (entries) {
        if (entries[0].isIntersecting) {
          fan.classList.add('open');
          watch.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    watch.observe(fan);
  })();

  // ---------- Les réalisations de l'accueil s'empilent : la carte recouverte recule un peu ----------
  (function () {
    var cards = [].slice.call(document.querySelectorAll('.cases.stack .case'));
    if (cards.length < 2) return;
    cards.forEach(function (card, k) {
      card.style.setProperty('--k', k);
    });
    if (still) return;
    var ticking = false;
    var update = function () {
      ticking = false;
      // Toutes les mesures d'abord, puis les écritures (sinon chaque carte relancerait une mise en page).
      var boxes = cards.map(function (card) {
        return card.getBoundingClientRect();
      });
      cards.forEach(function (card, k) {
        var progress = 0;
        if (k + 1 < cards.length) {
          var a = boxes[k];
          // 0 quand la suivante est encore sous la carte, 1 quand elle l'a entièrement recouverte.
          progress = Math.min(Math.max((a.bottom - boxes[k + 1].top) / a.height, 0), 1);
        }
        var s = String(1 - progress * 0.06);
        var o = String(1 - progress * 0.45);
        if (card._s !== s) card.style.setProperty('--s', (card._s = s));
        if (card._o !== o) card.style.setProperty('--o', (card._o = o));
      });
    };
    window.addEventListener(
      'scroll',
      function () {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(update);
        }
      },
      { passive: true },
    );
    window.addEventListener('resize', update);
    update();
  })();

  // ---------- Onglets des services (accueil) : un clic ou les flèches du clavier changent de service ----------
  [].forEach.call(document.querySelectorAll('[data-tabs]'), function (box) {
    var tabs = [].slice.call(box.querySelectorAll('[role="tab"]'));
    function select(tab, focus) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        var panel = document.getElementById(t.getAttribute('aria-controls'));
        panel.hidden = !on;
        panel.classList.toggle('show', on);
      });
      if (focus) tab.focus();
    }
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function () {
        select(tab);
      });
      tab.addEventListener('keydown', function (event) {
        var next = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(tabs[(next + tabs.length) % tabs.length], true);
      });
    });
  });

  // ---------- Les quatre étapes : elles défilent seules, les traits du bas permettent de choisir ----------
  [].forEach.call(document.querySelectorAll('[data-steps]'), function (box) {
    var cards = [].slice.call(box.querySelectorAll('.step-card'));
    var dots = [].slice.call(box.querySelectorAll('.step-dots button'));
    var current = 0;
    var timer = null;
    function show(index) {
      current = (index + cards.length) % cards.length;
      cards.forEach(function (card, i) {
        card.hidden = i !== current;
        card.classList.toggle('show', i === current);
      });
      dots.forEach(function (dot, i) {
        dot.setAttribute('aria-current', String(i === current));
      });
    }
    function start() {
      if (still || timer) return;
      timer = setInterval(function () {
        show(current + 1);
      }, 4500);
    }
    function stop() {
      clearInterval(timer);
      timer = null;
    }
    dots.forEach(function (dot, i) {
      dot.addEventListener('click', function () {
        stop();
        show(i);
      });
    });
    box.addEventListener('mouseenter', stop);
    box.addEventListener('mouseleave', start);
    start();
  });


  // ---------- Accueil : le carrousel des services (la carte la plus proche du centre est mise en avant) ----------
  // Il tourne sans fin (30 novembre 2026) : quelques copies des cartes sont posées avant et après les vraies. Quand le
  // défilement s'arrête sur une copie, la rangée est replacée d'un coup sur la vraie carte, à l'identique : on ne voit
  // jamais la rangée repartir en arrière après la dernière carte.
  [].forEach.call(document.querySelectorAll('[data-carousel]'), function (box) {
    var track = box.querySelector('[data-carousel-track]');
    var real = [].slice.call(track.children);
    var n = real.length;
    var dotsBox = box.querySelector('[data-carousel-dots]');
    var en = document.documentElement.lang === 'en';
    // Une copie ne se lit pas, ne se parcourt pas au clavier et ne garde pas l'ancre de la carte (#service-web…).
    var copy = function (slide) {
      var clone = slide.cloneNode(true);
      clone.removeAttribute('id');
      clone.setAttribute('aria-hidden', 'true');
      clone.setAttribute('inert', '');
      clone.classList.add('is-copy');
      [].forEach.call(clone.querySelectorAll('a, button'), function (el) {
        el.setAttribute('tabindex', '-1');
      });
      return clone;
    };
    var k = n > 1 ? Math.min(n, 3) : 0;
    real.slice(0, k).forEach(function (slide) {
      track.appendChild(copy(slide));
    });
    real.slice(n - k).reverse().forEach(function (slide) {
      track.insertBefore(copy(slide), track.firstChild);
    });
    var slides = [].slice.call(track.children);
    // Le rang d'une carte (copie ou vraie) parmi les vraies : 0 à n - 1.
    var realIndex = function (i) {
      return (((i - k) % n) + n) % n;
    };
    var dots = real.map(function (slide, i) {
      var dot = document.createElement('button');
      dot.type = 'button';
      dot.setAttribute('aria-label', (en ? 'Service ' : 'Service ') + (i + 1));
      dot.addEventListener('click', function () {
        go(k + i);
      });
      dotsBox.appendChild(dot);
      return dot;
    });
    var current = -1;
    var place = function (i) {
      var slide = slides[i];
      return slide.offsetLeft - (track.clientWidth - slide.offsetWidth) / 2;
    };
    function go(i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: place(i), behavior: still ? 'auto' : 'smooth' });
    }
    function mark() {
      var middle = track.scrollLeft + track.clientWidth / 2;
      var best = 0;
      var gap = Infinity;
      slides.forEach(function (slide, i) {
        var d = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
        if (d < gap) {
          gap = d;
          best = i;
        }
      });
      if (best === current) return;
      current = best;
      slides.forEach(function (slide, i) {
        slide.classList.toggle('is-on', i === best);
      });
      dots.forEach(function (dot, i) {
        dot.setAttribute('aria-current', String(i === realIndex(best)));
      });
    }
    // Replace la rangée sur la vraie carte quand elle s'est arrêtée sur une copie (sans animation ni aimantation).
    var touching = false;
    function settle() {
      if (!k || touching) return;
      mark();
      if (current >= k && current < k + n) return;
      var target = k + realIndex(current);
      track.classList.add('is-jumping');
      track.style.scrollSnapType = 'none';
      track.style.scrollBehavior = 'auto';
      track.scrollLeft = place(target);
      current = -1;
      mark();
      requestAnimationFrame(function () {
        requestAnimationFrame(function () {
          track.style.scrollSnapType = '';
          track.style.scrollBehavior = '';
          track.classList.remove('is-jumping');
        });
      });
    }
    var waiting = false;
    var resting = 0;
    track.addEventListener(
      'scroll',
      function () {
        clearTimeout(resting);
        resting = setTimeout(settle, 160);
        if (waiting) return;
        waiting = true;
        requestAnimationFrame(function () {
          waiting = false;
          mark();
        });
      },
      { passive: true },
    );
    track.addEventListener(
      'touchstart',
      function () {
        touching = true;
      },
      { passive: true },
    );
    track.addEventListener('touchend', function () {
      touching = false;
      clearTimeout(resting);
      resting = setTimeout(settle, 160);
    });
    // Les flèches sont facultatives : la couverture de l'accueil n'en a plus (17 novembre 2026).
    var prev = box.querySelector('[data-carousel-prev]');
    var next = box.querySelector('[data-carousel-next]');
    if (prev) {
      prev.addEventListener('click', function () {
        go(current - 1);
      });
    }
    if (next) {
      next.addEventListener('click', function () {
        go(current + 1);
      });
    }
    // Au clavier : le focus sur un lien d'une carte la ramène au centre.
    track.addEventListener('focusin', function (event) {
      var i = slides.indexOf(event.target.closest('.svc-slide'));
      if (i >= 0 && i !== current) go(i);
    });
    window.addEventListener('resize', function () {
      var keep = current >= 0 ? current : k + 1;
      track.style.scrollBehavior = 'auto';
      track.scrollLeft = place(keep);
      track.style.scrollBehavior = '';
      current = -1;
      mark();
    });
    track.scrollLeft = place(k + Math.min(1, n - 1));
    mark();

    // Défilement automatique (data-autoplay) : une carte toutes les 4,5 secondes, ou au rythme donné en millisecondes
    // (data-autoplay="3000" sur l'accueil). Il s'arrête tant que la souris
    // est sur le carrousel, qu'un de ses éléments a le focus, qu'on le touche, ou qu'il n'est pas à l'écran.
    if (!box.hasAttribute('data-autoplay') || still) return;
    var hovered = false;
    var focused = false;
    var touched = false;
    var visible = false;
    var timer = 0;
    var every = Number(box.getAttribute('data-autoplay')) || 4500;
    function restart() {
      clearInterval(timer);
      timer = setInterval(function () {
        if (hovered || focused || touched || !visible || document.hidden) return;
        go(current + 1);
      }, every);
    }
    box.addEventListener('mouseenter', function () {
      hovered = true;
    });
    box.addEventListener('mouseleave', function () {
      hovered = false;
      restart();
    });
    box.addEventListener('focusin', function () {
      focused = true;
    });
    box.addEventListener('focusout', function () {
      focused = false;
    });
    track.addEventListener(
      'touchstart',
      function () {
        touched = true;
      },
      { passive: true },
    );
    track.addEventListener('touchend', function () {
      setTimeout(function () {
        touched = false;
        restart();
      }, 1500);
    });
    box.addEventListener('click', restart);
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
      }, { threshold: 0.35 }).observe(box);
    } else {
      visible = true;
    }
    restart();
  });

  // ---------- Accueil : la fiche d'un outil s'ouvre en fenêtre au clic ----------
  (function () {
    var dialog = document.querySelector('[data-tool-dialog]');
    var body = dialog && dialog.querySelector('[data-tool-body]');
    if (!dialog || !body || typeof dialog.showModal !== 'function') return;
    var opener = null;
    [].forEach.call(document.querySelectorAll('[data-tool]'), function (button) {
      button.addEventListener('click', function () {
        var note = document.querySelector('[data-tool-note="' + button.getAttribute('data-tool') + '"]');
        if (!note) return;
        body.innerHTML = '';
        body.appendChild(note.cloneNode(true));
        var title = body.querySelector('h3');
        dialog.setAttribute('aria-label', title ? title.textContent : '');
        opener = button.getAttribute('aria-hidden') === 'true' ? null : button;
        dialog.showModal();
      });
    });
    dialog.querySelector('[data-tool-close]').addEventListener('click', function () {
      dialog.close();
    });
    dialog.addEventListener('close', function () {
      if (opener) opener.focus({ preventScroll: true });
    });
  })();

  // ---------- Accueil : l'interrupteur « le prestataire habituel / One Technologie » ----------
  [].forEach.call(document.querySelectorAll('[data-switch]'), function (box) {
    var buttons = [].slice.call(box.querySelectorAll('[data-switch-to]'));
    buttons.forEach(function (button) {
      button.addEventListener('click', function () {
        var to = button.getAttribute('data-switch-to');
        buttons.forEach(function (b) {
          b.setAttribute('aria-pressed', String(b === button));
        });
        [].forEach.call(box.querySelectorAll('[data-switch-panel]'), function (panel) {
          panel.hidden = panel.getAttribute('data-switch-panel') !== to;
        });
      });
    });
  });

  var bar = document.querySelector('.bar');
  var stage = document.querySelector('[data-parallax]');
  var steps = document.querySelector('[data-progress]');
  var queued = false;

  // Barre du haut des deux parties du site (16 novembre 2026, demandé par l'utilisateur), quatre états :
  //  - en haut de page : la barre entière, sans fond (pas de classe « stuck ») ;
  //  - on descend : elle se cache (« hide ») ; juste sous le haut de page, elle reste entière, avec son fond ;
  //  - on remonte : seule la « tête du logo » reste, dans une pastille de verre au centre (« mini ») ;
  //  - pastille survolée, touchée ou atteinte au clavier : elle s'étire jusqu'à la barre entière (« mini open »).
  // Elle se replie 300 ms après le départ du curseur, jamais tant qu'une de ses listes est ouverte (langue, menu,
  // aperçu de l'Éducation sous le curseur) ni tant qu'un de ses éléments a le focus clavier.
  // Les pages de l'Éducation suivent la même logique (17 novembre 2026) ; la page « Demander un devis » n'a pas de barre.
  var lastY = window.scrollY;
  var pill = bar ? bar.querySelector('.bar-pill') : null;
  var barMode = '';
  var barHovered = false;
  var touchOpen = false;
  var closeTimer = 0;
  function barBusy() {
    return bar.querySelector('[aria-expanded="true"]') || bar.querySelector(':focus-visible');
  }
  function setBarOpen(open) {
    if (bar.classList.contains('open') === open) return;
    bar.classList.toggle('open', open);
    if (!open) touchOpen = false;
  }
  function setBarMode(mode) {
    if (barMode === mode) return;
    barMode = mode;
    bar.classList.toggle('hide', mode === 'hide');
    bar.classList.toggle('mini', mode === 'mini');
    if (mode !== 'mini') setBarOpen(false);
  }
  function closeBarSoon() {
    clearTimeout(closeTimer);
    closeTimer = setTimeout(function () {
      if (!barHovered && !touchOpen && !barBusy()) setBarOpen(false);
    }, 300);
  }
  function hideBar(y) {
    if (!pill) return;
    if (y <= 12) {
      lastY = y;
      setBarMode('top');
      return;
    }
    if (!barMode || barMode === 'top') {
      // Page ouverte au milieu (rechargement, ancre) ou on vient de quitter le haut de page.
      if (!barMode) setBarMode('mini');
      else if (y > lastY) setBarMode('full');
    }
    var delta = y - lastY;
    if (Math.abs(delta) < 6) return;
    lastY = y;
    // Ouverte au doigt : elle se replie dès qu'on fait défiler.
    if (touchOpen) setBarOpen(false);
    if (delta > 0) {
      if (barBusy() || (barHovered && bar.classList.contains('open'))) return;
      setBarMode(y > 80 ? 'hide' : 'full');
    } else if (barMode === 'hide') {
      setBarMode('mini');
    }
  }
  if (pill) {
    // L'animation d'arrivée du logo (couronne, puis sourire) est jouée une fois ; ensuite, le survol fait sauter la couronne.
    var brand = bar.querySelector('.brand, .logo');
    var logoDone = function () {
      brand.classList.add('logo-done');
    };
    brand.addEventListener('animationend', function (event) {
      if (event.animationName === 'smile-draw' || event.animationName === 'smile-in') logoDone();
    });
    setTimeout(logoDone, 4000);
    var pointerKind = '';
    pill.addEventListener('pointerdown', function (event) {
      pointerKind = event.pointerType;
    });
    pill.addEventListener('click', function () {
      setBarOpen(true);
      if (pointerKind === 'touch' || pointerKind === 'pen') touchOpen = true;
      pointerKind = '';
    });
    // Au clavier, la pastille ouvre la barre et passe la main au logo (la pastille disparaît de la barre ouverte).
    pill.addEventListener('focus', function () {
      if (!pill.matches(':focus-visible')) return;
      setBarOpen(true);
      brand.focus();
    });
    bar.addEventListener('pointerenter', function (event) {
      if (event.pointerType !== 'mouse') return;
      barHovered = true;
      clearTimeout(closeTimer);
      if (barMode === 'mini') setBarOpen(true);
    });
    bar.addEventListener('pointerleave', function (event) {
      if (event.pointerType !== 'mouse') return;
      barHovered = false;
      closeBarSoon();
    });
    bar.addEventListener('focusin', function () {
      if (!bar.querySelector(':focus-visible')) return;
      clearTimeout(closeTimer);
      if (barMode === 'hide') setBarMode('mini');
      if (barMode === 'mini') setBarOpen(true);
    });
    bar.addEventListener('focusout', function () {
      setTimeout(function () {
        if (!bar.querySelector(':focus-visible')) closeBarSoon();
      }, 0);
    });
    // Un toucher ailleurs replie la barre ouverte au doigt.
    document.addEventListener(
      'pointerdown',
      function (event) {
        if (touchOpen && !bar.contains(event.target)) setBarOpen(false);
      },
      { passive: true },
    );
    // Une liste de la barre qui se ferme (langue, menu) : la barre se replie si plus rien ne la retient.
    document.addEventListener('one-bar-popup', function () {
      if (bar.classList.contains('open')) closeBarSoon();
    });
    if (burger)
      burger.addEventListener('click', function () {
        setTimeout(function () {
          if (bar.classList.contains('open')) closeBarSoon();
        }, 0);
      });
  }

  // Une variable CSS n'est réécrite que si sa valeur change : une écriture identique ferait quand même recalculer
  // les styles de l'élément à chaque image du défilement.
  function setVar(el, name, value) {
    var key = '_v' + name;
    if (el[key] === value) return;
    el[key] = value;
    el.style.setProperty(name, value);
  }

  function onScroll() {
    queued = false;
    // Toutes les mesures d'abord (une seule mise en page), puis toutes les écritures.
    var y = window.scrollY;
    var h = window.innerHeight;
    var stageTop = !still && stage ? stage.getBoundingClientRect().top : 0;
    var pinned = !still && steps && pin && pin.classList.contains('pin');
    var frise = pinned ? friseMeasure() : 0;
    var stepsBox = !still && steps && !pinned ? steps.getBoundingClientRect() : null;

    if (bar) bar.classList.toggle('stuck', y > 12);
    hideBar(y);

    if (still) return;
    // Couverture : l'écran et le téléphone glissent l'un sur l'autre.
    if (stage) {
      var shift = Math.max(-1, Math.min(1, (h * 0.5 - stageTop) / h));
      setVar(stage, '--shift', shift.toFixed(3));
    }
    // Étapes : le trait bleu descend avec la lecture.
    if (pinned) {
      friseStory(frise);
    } else if (stepsBox) {
      var fill = Math.max(0, Math.min(1, (h * 0.62 - stepsBox.top) / stepsBox.height));
      setVar(steps, '--fill', fill.toFixed(3));
    }
  }

  // « Notre façon de travailler » racontée au défilement : la scène reste à l'écran (classe « pin ») et
  // l'avancée dans la section joue l'histoire. Pour chaque étape k, de T = k à T = k + 1 : elle apparaît,
  // le trait noir s'allonge jusqu'à elle, puis l'entoure. La dernière étape reste un instant affichée seule.
  var pin = document.querySelector('[data-frise-pin]');
  var friseSteps = pin ? [].slice.call(pin.querySelectorAll('.frise-step')) : [];
  var pinMedia = window.matchMedia('(min-width: 901px) and (min-height: 640px)');
  function clamp01(x) {
    return Math.max(0, Math.min(1, x));
  }
  var friseIllus = friseSteps.map(function (step) {
    return step.querySelector('.frise-illu');
  });
  // Avancée dans la section, de 0 à 1 (lecture seule).
  function friseMeasure() {
    var box = pin.getBoundingClientRect();
    var span = pin.offsetHeight - window.innerHeight;
    return span > 0 ? clamp01(-box.top / span) : 1;
  }
  function friseStory(p) {
    var t = p * (friseSteps.length + 0.4);
    var fill = 0;
    friseSteps.forEach(function (step, k) {
      var a = clamp01((t - k) / 0.3);
      var line = k === 0 ? 1 : clamp01((t - k - 0.3) / 0.35);
      var ring = clamp01((t - k - (k === 0 ? 0.3 : 0.65)) / 0.35);
      if (k > 0) fill += line / (friseSteps.length - 1);
      if (!step.classList.contains('in')) step.classList.add('in');
      setVar(step, '--a', a.toFixed(3));
      setVar(friseIllus[k], '--r', ring.toFixed(3));
    });
    setVar(steps, '--fill', fill.toFixed(3));
  }
  function frisePin() {
    if (!pin) return;
    var on = pinMedia.matches && !still;
    pin.classList.toggle('pin', on);
    if (!on) {
      friseSteps.forEach(function (step, k) {
        step.style.removeProperty('--a');
        friseIllus[k].style.removeProperty('--r');
        step['_v--a'] = friseIllus[k]['_v--r'] = undefined;
      });
    }
  }
  frisePin();
  if (pinMedia.addEventListener) pinMedia.addEventListener('change', function () {
    frisePin();
    onScroll();
  });

  window.addEventListener(
    'scroll',
    function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(onScroll);
    },
    { passive: true },
  );
  window.addEventListener('resize', onScroll);
  onScroll();

  // ---------- Dessin platine : un reflet de lumière suit la souris sur le verre ----------
  // Seulement avec une souris (pas au doigt) et si l'appareil ne demande pas moins de mouvement. Le reflet est une
  // couche de fond ajoutée par la classe « glare-on » (entreprise.css), placée par --gx et --gy.
  (function () {
    if (still || !matchMedia('(pointer: fine)').matches || !document.body.classList.contains('company')) return;
    var cible = null;
    var x = 0;
    var y = 0;
    var prevu = false;
    var place = function () {
      prevu = false;
      if (!cible) return;
      var r = cible.getBoundingClientRect();
      cible.style.setProperty('--gx', (x - r.left).toFixed(0) + 'px');
      cible.style.setProperty('--gy', (y - r.top).toFixed(0) + 'px');
    };
    document.addEventListener(
      'pointermove',
      function (e) {
        var verre = e.target.closest ? e.target.closest('.glass, .how-card, .svc, .value, .testi-card, .contact-cards a, .tab-panel, .case-info, .faq details') : null;
        if (verre !== cible) {
          if (cible) cible.classList.remove('glare-on');
          cible = verre;
          if (cible) cible.classList.add('glare-on');
        }
        x = e.clientX;
        y = e.clientY;
        if (cible && !prevu) {
          prevu = true;
          requestAnimationFrame(place);
        }
      },
      { passive: true },
    );
    document.addEventListener('pointerleave', function () {
      if (cible) cible.classList.remove('glare-on');
      cible = null;
    });
  })();

  // ---------- Les animations en boucle d'un bloc qui n'est pas à l'écran sont mises en pause ----------
  // Classe « offscreen » (les deux feuilles de style) : le navigateur ne recalcule plus ces dessins à chaque image
  // quand personne ne les voit ; ils reprennent là où ils en étaient quand le bloc revient à l'écran.
  (function () {
    if (still || !('IntersectionObserver' in window)) return;
    var blocks = [].slice.call(document.querySelectorAll('main > *:not(dialog), body > footer'));
    // Les dessins animés (parties « a-… ») sont aussi suivis un par un : une longue section (la liste des services)
    // reste à l'écran pendant longtemps, mais la plupart de ses dessins n'y sont pas.
    [].forEach.call(document.querySelectorAll('svg [class^="a-"], svg [class*=" a-"]'), function (part) {
      var svg = part.closest('svg');
      while (svg && svg.parentElement && svg.parentElement.closest('svg')) svg = svg.parentElement.closest('svg');
      if (svg && blocks.indexOf(svg) < 0) blocks.push(svg);
    });
    var watch = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          entry.target.classList.toggle('offscreen', !entry.isIntersecting);
        });
      },
      { rootMargin: '150px 0px' },
    );
    [].forEach.call(blocks, function (block) {
      watch.observe(block);
    });
  })();

  // ---------- Notes en étoiles des projets et des services (1er décembre 2026) ----------
  // Le bloc [data-rate] d'un projet montre la moyenne, le nombre de notes et les avis publiés, lus sur le serveur. Sur
  // la page Services, chaque service a un badge [data-rate-badge] (visage selon la note, étoiles) et un bouton rond « + »
  // ; ses avis écrits s'affichent parmi les témoignages (page Réalisations). « Noter » ou « + » ouvre la fenêtre
  // [data-rate-dialog] : la note part au serveur et n'apparaît qu'après validation dans l'Espace One Technologie.
  (function () {
    var blocks = [].slice.call(document.querySelectorAll('[data-rate]'));
    var dialog = document.querySelector('[data-rate-dialog]');
    if (!blocks.length || !dialog || !config.ratingsUrl) return;
    var t = function (fr, english) {
      return lang === 'en' ? english : fr;
    };
    var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6-5.4-2.9-5.4 2.9 1.1-6-4.5-4.2 6.1-.8z"/></svg>';
    var number = function (value) {
      var text = value.toFixed(1);
      return lang === 'en' ? text : text.replace('.', ',');
    };
    var day = function (iso) {
      try {
        return new Date(iso).toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
      } catch (e) {
        return '';
      }
    };
    var countText = function (n) {
      return n > 1 ? t(n + ' notes', n + ' ratings') : t('1 note', '1 rating');
    };

    function review(item) {
      var li = document.createElement('li');
      li.className = 'rate-item';
      var head = document.createElement('p');
      head.className = 'rate-item-head';
      var name = document.createElement('b');
      name.textContent = item.name;
      var stars = document.createElement('span');
      stars.className = 'rate-item-stars';
      stars.setAttribute('aria-label', t(item.rating + ' sur 5', item.rating + ' out of 5'));
      for (var n = 1; n <= 5; n++) {
        var star = document.createElement('span');
        star.innerHTML = STAR;
        if (n <= item.rating) star.className = 'on';
        stars.appendChild(star);
      }
      var date = document.createElement('small');
      date.textContent = day(item.createdAt);
      head.appendChild(name);
      head.appendChild(stars);
      head.appendChild(date);
      li.appendChild(head);
      if (item.text) {
        var text = document.createElement('p');
        text.className = 'rate-item-text';
        text.textContent = item.text;
        li.appendChild(text);
      }
      return li;
    }

    // Le visage du badge : 0 pas encore de note, puis de 1 (déçu, moins de 1,5) à 5 (ravi, 4,5 et plus).
    var level = function (summary) {
      if (!summary || !summary.count) return 0;
      var a = summary.average;
      return a < 1.5 ? 1 : a < 2.5 ? 2 : a < 3.5 ? 3 : a < 4.5 ? 4 : 5;
    };
    var nameOf = function (block) {
      return lang === 'en' ? block.getAttribute('data-rate-name-en') : block.getAttribute('data-rate-name');
    };
    var summaryText = function (summary) {
      return t('Note moyenne : ' + number(summary.average) + ' sur 5, ' + countText(summary.count), 'Average rating: ' + number(summary.average) + ' out of 5, ' + countText(summary.count));
    };
    var summaries = {};

    function fillBadge(row, summary) {
      row.setAttribute('data-level', String(level(summary)));
      row.querySelector('[data-rate-stars]').style.setProperty('--pct', summary && summary.count ? (summary.average / 5) * 100 + '%' : '0%');
      row.querySelector('.rate-badge').setAttribute('aria-label', summary && summary.count ? summaryText(summary) : t('Pas encore de note', 'No ratings yet'));
    }

    function fill(block, summary) {
      if (block.hasAttribute('data-rate-badge')) return fillBadge(block, summary);
      var avg = block.querySelector('[data-rate-avg]');
      var stars = block.querySelector('[data-rate-stars]');
      var count = block.querySelector('[data-rate-count]');
      var list = block.querySelector('[data-rate-list]');
      var sum = block.querySelector('.rate-sum');
      if (!summary || !summary.count) {
        block.classList.add('empty');
        stars.style.setProperty('--pct', '0%');
        return;
      }
      block.classList.remove('empty');
      avg.textContent = number(summary.average);
      stars.style.setProperty('--pct', (summary.average / 5) * 100 + '%');
      count.textContent = countText(summary.count);
      sum.setAttribute('role', 'img');
      sum.setAttribute('aria-label', summaryText(summary));
      list.innerHTML = '';
      summary.reviews.forEach(function (item) {
        list.appendChild(review(item));
      });
      list.hidden = false;
    }

    fetch(config.ratingsUrl)
      .then(function (response) {
        return response.ok ? response.json() : [];
      })
      .then(function (list) {
        (list || []).forEach(function (s) {
          summaries[s.target] = s;
        });
        blocks.forEach(function (block) {
          fill(block, summaries[block.getAttribute('data-rate')]);
        });
      })
      .catch(function () {
        blocks.forEach(function (block) {
          fill(block, null);
        });
      });

    // La fenêtre « Noter ».
    var form = dialog.querySelector('[data-rate-form]');
    var body = dialog.querySelector('[data-rate-body]');
    var done = dialog.querySelector('[data-rate-done]');
    var error = dialog.querySelector('[data-rate-error]');
    var send = dialog.querySelector('[data-rate-send]');
    var forLine = dialog.querySelector('[data-rate-for]');
    var pick = dialog.querySelector('[data-rate-pick]');
    var target = '';
    var opener = null;
    var showError = function (text) {
      error.textContent = text;
      error.hidden = !text;
    };
    var checked = function () {
      var input = form.querySelector('input[name="rating"]:checked');
      return input ? Number(input.value) : 0;
    };
    pick.addEventListener('change', function () {
      pick.setAttribute('data-value', String(checked()));
    });
    function openRate(block, focusBack) {
      target = block.getAttribute('data-rate');
      opener = focusBack;
      var name = nameOf(block);
      forLine.textContent = t('Pour « ' + name + ' », publiée après relecture.', 'For “' + name + '”, published once read by our team.');
      showError('');
      body.hidden = false;
      done.hidden = true;
      dialog.showModal();
    }
    blocks.forEach(function (block) {
      var button = block.querySelector('[data-rate-open]');
      if (button)
        button.addEventListener('click', function () {
          openRate(block, button);
        });
    });

    [].forEach.call(dialog.querySelectorAll('[data-rate-close]'), function (button) {
      button.addEventListener('click', function () {
        dialog.close();
      });
    });
    dialog.addEventListener('close', function () {
      if (opener) opener.focus();
    });

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var v = {
        target: target,
        name: String(data.get('name') || '').trim(),
        email: String(data.get('email') || '').trim(),
        rating: checked(),
        text: String(data.get('text') || '').trim(),
        consent: data.get('consent') === 'on',
        website: String(data.get('website') || ''),
        lang: lang,
      };
      if (!v.rating) return showError(t('Choisissez une note.', 'Choose a rating.'));
      if (!v.name) return showError(t('Indiquez votre nom.', 'Please enter your name.'));
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) return showError(t('Indiquez une adresse e-mail complète.', 'Please enter a complete e-mail address.'));
      if (!v.consent) return showError(t('Cochez la case pour accepter la publication.', 'Tick the box to accept publication.'));
      showError('');
      send.disabled = true;
      send.classList.add('busy');
      fetch(config.ratingsUrl, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(v) })
        .then(function (response) {
          if (response.ok) return null;
          return response
            .json()
            .catch(function () {
              return {};
            })
            .then(function (answer) {
              throw new Error((lang === 'fr' && answer && answer.error) || t('Votre note n’a pas pu partir. Réessayez dans quelques instants.', 'Your rating could not be sent. Try again in a moment.'));
            });
        })
        .then(function () {
          form.reset();
          pick.setAttribute('data-value', String(checked()));
          body.hidden = true;
          done.hidden = false;
          done.focus();
        })
        .catch(function (problem) {
          showError(problem instanceof TypeError ? t('Pas de connexion internet. Vérifiez votre réseau, puis réessayez.', 'No internet connection. Check your network, then try again.') : problem.message);
        })
        .then(function () {
          send.disabled = false;
          send.classList.remove('busy');
        });
    });
  })();

  // ---------- Barre de défilement du site (1er décembre 2026) ----------
  // Celle de Windows est masquée (styles « page-scroll ») et remplacée par une barre fine au dessin du site, posée au
  // bord droit. Elle n'apparaît que pendant le défilement, quand la souris s'approche du bord droit ou pendant qu'on la
  // fait glisser, puis s'efface. Elle se fait glisser à la souris, et un clic sur son rail avance d'un écran.
  // Seulement avec une souris ou un pavé tactile : sur téléphone et tablette, l'indicateur du système apparaît déjà
  // seulement pendant le défilement.
  (function () {
    if (!matchMedia('(pointer: fine)').matches) return;
    root.classList.add('page-scroll-on');
    var rail = document.createElement('div');
    rail.className = 'page-scroll';
    rail.setAttribute('aria-hidden', 'true');
    var thumb = document.createElement('div');
    thumb.className = 'page-scroll-thumb';
    rail.appendChild(thumb);
    document.body.appendChild(rail);

    var hideTimer = 0;
    var dragging = false;
    var hovering = false;
    var startY = 0;
    var startScroll = 0;
    var thumbH = 0;
    var railH = 0;
    var max = 0;
    var queued = false;

    function locked() {
      return getComputedStyle(root).overflowY === 'hidden';
    }
    function measure() {
      var view = root.clientHeight;
      max = Math.max(0, root.scrollHeight - view);
      railH = rail.clientHeight;
      thumbH = max > 0 ? Math.max(44, Math.round((railH * view) / root.scrollHeight)) : 0;
      thumb.style.height = thumbH + 'px';
      rail.classList.toggle('none', max < 2 || locked());
    }
    function place() {
      queued = false;
      if (!max) return;
      var y = (window.scrollY / max) * (railH - thumbH);
      thumb.style.transform = 'translateY(' + Math.round(Math.min(railH - thumbH, Math.max(0, y))) + 'px)';
    }
    function queue() {
      if (queued) return;
      queued = true;
      requestAnimationFrame(place);
    }
    function show() {
      rail.classList.add('on');
      clearTimeout(hideTimer);
      hideTimer = setTimeout(function () {
        if (!dragging && !hovering) rail.classList.remove('on');
      }, 1100);
    }

    window.addEventListener(
      'scroll',
      function () {
        queue();
        show();
      },
      { passive: true },
    );
    window.addEventListener('resize', function () {
      measure();
      queue();
    });
    if ('ResizeObserver' in window) {
      new ResizeObserver(function () {
        measure();
        queue();
      }).observe(document.body);
    }
    // Une fenêtre ouverte bloque la page (html:has(dialog[open])) : la barre se retire pendant ce temps.
    new MutationObserver(function () {
      measure();
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });

    // La souris près du bord droit fait revenir la barre.
    document.addEventListener(
      'mousemove',
      function (event) {
        if (window.innerWidth - event.clientX < 28 && max > 0) show();
      },
      { passive: true },
    );
    rail.addEventListener('mouseenter', function () {
      hovering = true;
      show();
    });
    rail.addEventListener('mouseleave', function () {
      hovering = false;
      show();
    });

    thumb.addEventListener('pointerdown', function (event) {
      if (event.button !== 0) return;
      event.preventDefault();
      dragging = true;
      startY = event.clientY;
      startScroll = window.scrollY;
      rail.classList.add('drag');
      thumb.setPointerCapture(event.pointerId);
    });
    thumb.addEventListener('pointermove', function (event) {
      if (!dragging) return;
      var ratio = max / Math.max(1, railH - thumbH);
      window.scrollTo({ top: startScroll + (event.clientY - startY) * ratio, behavior: 'instant' });
    });
    function stop() {
      if (!dragging) return;
      dragging = false;
      rail.classList.remove('drag');
      show();
    }
    thumb.addEventListener('pointerup', stop);
    thumb.addEventListener('pointercancel', stop);
    // Un clic sur le rail, au-dessus ou au-dessous de la barre : un écran plus haut ou plus bas.
    rail.addEventListener('pointerdown', function (event) {
      if (event.target !== rail || event.button !== 0) return;
      var top = thumb.getBoundingClientRect().top;
      var page = root.clientHeight * 0.9;
      window.scrollBy({ top: event.clientY < top ? -page : page, behavior: still ? 'auto' : 'smooth' });
    });

    measure();
    place();
  })();

  // ---------- Hors connexion (4 décembre 2026) ----------
  // Le service worker ne garde que la page hors connexion et le jeu (apps/jeu/src/sw) : il la montre quand une page
  // du site ne s'ouvre plus faute de réseau. Pas d'inscription quand le visiteur demande d'économiser ses données.
  (function () {
    if (!('serviceWorker' in navigator) || (navigator.connection && navigator.connection.saveData)) return;
    function inscrire() {
      navigator.serviceWorker.register((root.getAttribute('data-base') || '') + 'sw.js').catch(function () {});
    }
    if (document.readyState === 'complete') inscrire();
    else window.addEventListener('load', inscrire);
  })();

  // La pilule « Pas de connexion · Jouer à Opération Couronne » : en bas de la page ouverte quand la connexion coupe,
  // retirée dès qu'elle revient. Pages de l'entreprise seulement (pas de jeu sur celles de l'Éducation).
  (function () {
    if (!document.body.classList.contains('company')) return;
    var pill = null;
    var en = root.lang === 'en';
    // Adresse complète, de la même origine que la page et dans sa langue, aux deux adresses du site. Elle part de la
    // portée du service worker (là où est sw.js), sinon de data-base ("../" sur une page anglaise) appliqué à
    // l'adresse de la page, jamais du <base> de la page introuvable (qui pointe vers onetechnologie.com).
    function adresseJeu() {
      var sw = navigator.serviceWorker && navigator.serviceWorker.controller;
      var depart = sw ? new URL('./', sw.scriptURL) : new URL(root.getAttribute('data-base') || './', location.href);
      return new URL((en ? 'en/' : '') + 'hors-connexion.html', depart).href;
    }
    function show() {
      if (pill) return;
      // Une zone annoncée par les lecteurs d'écran, qui porte le lien (seul élément en verre).
      pill = document.createElement('div');
      pill.className = 'offline-wrap';
      pill.setAttribute('role', 'status');
      var link = document.createElement('a');
      link.className = 'offline-pill';
      link.href = adresseJeu();
      link.innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8.5a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 15.5a5 5 0 0 1 7 0M3 3l18 18"/><circle cx="12" cy="19" r="1"/></svg>' +
        '<span></span>';
      link.lastChild.textContent = en ? 'No connection · Play Operation Crown' : 'Pas de connexion · Jouer à Opération Couronne';
      pill.appendChild(link);
      document.body.appendChild(pill);
    }
    function hide() {
      if (!pill) return;
      pill.remove();
      pill = null;
    }
    // Seulement si le service worker tient déjà la page : sans lui (première visite, économie de données, navigateur
    // trop ancien), la page hors connexion ne s'ouvrirait pas. Revérifié à chaque coupure.
    function offline() {
      if (navigator.serviceWorker && navigator.serviceWorker.controller) show();
    }
    window.addEventListener('offline', offline);
    window.addEventListener('online', hide);
    if (navigator.onLine === false) offline();
  })();

  // ---------- Noël ----------
  // Pendant les fêtes (classe « noel » posée dans le <head>, du 1er décembre au 6 janvier), les décorations sont posées
  // dans la page : guirlande lumineuse en haut de la première section, boules et neige sur la couverture de l'accueil,
  // neige, chaussette et cloches suspendues dans l'appel du bas de page, sapin et cadeaux à son pied, neige sur la
  // couverture des pages de l'Éducation, message dans le pied de page, et un élément de Noël dans le coin
  // de chaque bloc (modèles dans le <template id="noel">, fabriqué par construire.mjs).
  (function () {
    var modele = document.getElementById('noel');
    if (!root.classList.contains('noel') || !modele || !modele.content) return;
    var deco = modele.content;
    var nue = document.body.classList.contains('bare');
    var main = document.querySelector('main');
    var premiere = !nue && main && main.firstElementChild;
    if (premiere) guirlande(premiere);
    var couverture = document.querySelector('.hero-platine');
    if (couverture) {
      deco.querySelectorAll('.noel-pendu.p1, .noel-pendu.p2').forEach(function (b) { couverture.appendChild(b); });
      if (!still) neige(couverture);
    }
    var appel = document.querySelector('.end-cta');
    if (appel) {
      appel.classList.add('noel-host');
      deco.querySelectorAll('.noel-sol, .noel-pendu.p3, .noel-pendu.p4').forEach(function (d) { appel.appendChild(d); });
      if (!still) neige(appel);
    }
    // L'en-tête des pages intérieures de One Technologie (Services, Réalisations, À propos, Questions, Contact…) a sa neige.
    if (premiere && premiere.classList.contains('page-top') && !still) {
      premiere.classList.add('noel-host');
      neige(premiere);
    }
    // La couverture de la page Éducation (bleue) a sa neige.
    var couvEdu = document.body.classList.contains('edu') && document.querySelector('main > .page-hero');
    if (couvEdu && !still) {
      couvEdu.classList.add('noel-host');
      neige(couvEdu);
    }
    var message = deco.querySelector('.noel-msg');
    var bas = document.querySelector('.end-bottom');
    if (message && bas) bas.parentNode.insertBefore(message, bas);
    if (main && !nue) coins(main);

    // Un élément de Noël posé sur le bord du haut de chaque bloc de la page, tour à tour à droite et à gauche. Il est
    // placé dans <main> (et non dans le bloc, qui peut couper ce qui dépasse), à la hauteur du bloc, et replacé quand la
    // page change de taille.
    function coins(main) {
      var modeles = deco.querySelectorAll('.noel-coin');
      if (!modeles.length) return;
      var poses = [];
      Array.prototype.forEach.call(main.children, function (bloc) {
        if (bloc === premiere || /^(SCRIPT|TEMPLATE|DIALOG|NAV)$/.test(bloc.tagName) || bloc.classList.contains('facts-bar') || bloc.offsetHeight < 160) return;
        var coin = modeles[poses.length % modeles.length].cloneNode(true);
        coin.classList.add(poses.length % 2 ? 'gauche' : 'droite');
        poses.push([bloc, coin]);
      });
      if (!poses.length) return;
      main.classList.add('noel-main');
      poses.forEach(function (p) { main.appendChild(p[1]); });
      function place() {
        var marge = Math.min(40, Math.max(14, main.clientWidth * 0.03));
        poses.forEach(function (p) {
          var bloc = p[0], coin = p[1];
          // Pas assez de place au-dessus du bloc (un menu collé juste avant) : l'élément ne s'affiche pas.
          var avant = bloc.previousElementSibling;
          while (avant && getComputedStyle(avant).position === 'absolute') avant = avant.previousElementSibling;
          coin.style.display = avant && bloc.offsetTop - (avant.offsetTop + avant.offsetHeight) < coin.offsetHeight - 12 ? 'none' : '';
          coin.style.top = bloc.offsetTop - coin.offsetHeight + 12 + 'px';
          coin.style.left = (coin.classList.contains('gauche') ? bloc.offsetLeft + marge : bloc.offsetLeft + bloc.offsetWidth - coin.offsetWidth - marge) + 'px';
        });
      }
      place();
      if ('ResizeObserver' in window) new ResizeObserver(place).observe(main);
      window.addEventListener('load', place);
    }

    // La guirlande : dessinée à la largeur exacte du bloc (aucune ampoule coupée), redessinée quand il change de taille.
    // Ses jeux de lumière changent toutes les 6 secondes : chenillard, alternance, couleurs, vague, scintillement, plein feu.
    function guirlande(hote) {
      hote.classList.add('noel-host');
      var boite = document.createElement('div');
      boite.className = 'noel-guirlande';
      boite.setAttribute('aria-hidden', 'true');
      hote.insertBefore(boite, hote.firstChild);
      var couleurs = ['#FF8787', '#12B886', '#FFE066'];
      var largeur = 0;
      function dessine() {
        var w = Math.round(boite.clientWidth);
        if (!w || w === largeur) return;
        largeur = w;
        var petit = w < 600;
        var creux = Math.max(1, Math.round(w / (petit ? 150 : 210)));
        var pas = w / creux;
        var parCreux = Math.max(3, Math.round(pas / (petit ? 34 : 40)));
        var chute = petit ? 9 : 13;
        // Le fil continue au-delà des deux bouts et s'efface en fondu : on n'en voit pas l'extrémité.
        var fondu = petit ? 14 : 24;
        var trace = 'M' + (-pas).toFixed(1) + ' 6';
        for (var f = -1; f <= creux; f++) {
          trace += ' Q' + (f * pas + pas / 2).toFixed(1) + ' ' + (6 + chute * 2) + ' ' + ((f + 1) * pas).toFixed(1) + ' 6';
        }
        var ampoules = '';
        var n = 0;
        for (var c = 0; c < creux; c++) {
          var x0 = c * pas;
          for (var k = 0; k < parCreux; k++) {
            var t = (k + 0.5) / parCreux;
            var x = x0 + pas * t;
            var y = 6 + 2 * chute * 2 * t * (1 - t);
            var angle = (-Math.atan((2 * chute * 2 * (1 - 2 * t)) / pas) * 180) / Math.PI * 0.6;
            var teinte = couleurs[n % 3];
            ampoules +=
              '<g class="nb" style="--i:' + n + ';--c:' + (n % 3) + ';--r:' + Math.random().toFixed(2) + '" transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ') rotate(' + angle.toFixed(1) + ')">' +
              '<circle class="halo" cx="0" cy="15" r="17" fill="url(#noel-halo-' + (n % 3) + ')"/>' +
              '<path d="M0 5 C-7.5 8 -8.5 19 0 25 C8.5 19 7.5 8 0 5 Z" fill="#868E96" fill-opacity="0.45" stroke="#111111" stroke-width="1.5"/>' +
              '<path class="lum" d="M0 5 C-7.5 8 -8.5 19 0 25 C8.5 19 7.5 8 0 5 Z" fill="' + teinte + '" stroke="#111111" stroke-width="1.5"/>' +
              '<ellipse class="lum" cx="-2.6" cy="12" rx="1.6" ry="3.2" fill="#FFFFFF" opacity="0.75"/>' +
              '<rect x="-3.8" y="-1" width="7.6" height="7" rx="1.6" fill="#ADB5BD" stroke="#111111" stroke-width="1.4"/></g>';
            n++;
          }
        }
        var halos = couleurs
          .map(function (h, j) {
            return '<radialGradient id="noel-halo-' + j + '"><stop offset="0" stop-color="' + h + '" stop-opacity="0.75"/><stop offset="1" stop-color="' + h + '" stop-opacity="0"/></radialGradient>';
          })
          .join('');
        var bout = (fondu / (w + 2 * fondu)).toFixed(4);
        var fil =
          '<linearGradient id="noel-fil" gradientUnits="userSpaceOnUse" x1="' + -fondu + '" y1="0" x2="' + (w + fondu) + '" y2="0">' +
          '<stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset="' + bout + '" stop-color="currentColor"/>' +
          '<stop offset="' + (1 - bout).toFixed(4) + '" stop-color="currentColor"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient>';
        boite.innerHTML =
          '<svg width="' + w + '" height="' + (chute * 2 + 34) + '" viewBox="0 0 ' + w + ' ' + (chute * 2 + 34) + '" focusable="false"><defs>' + halos + fil + '</defs>' +
          '<path d="' + trace + '" fill="none" stroke="url(#noel-fil)" stroke-width="1.8"/>' +
          ampoules + '</svg>';
      }
      dessine();
      if ('ResizeObserver' in window) new ResizeObserver(dessine).observe(boite);
      else window.addEventListener('resize', dessine);
      if (still) return;
      var jeux = ['chenille', 'alterne', 'couleurs', 'vague', 'scintille', 'plein'];
      var tour = 0, minuteur = 0, visible = true;
      function joue() {
        jeux.forEach(function (j) { boite.classList.remove('jeu-' + j); });
        boite.classList.add('jeu-' + jeux[tour % jeux.length]);
        tour++;
      }
      function lance() {
        if (minuteur || !visible || document.hidden) return;
        boite.classList.remove('pause');
        joue();
        minuteur = setInterval(joue, 6000);
      }
      function arrete() {
        clearInterval(minuteur);
        minuteur = 0;
        boite.classList.add('pause');
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          visible = e[0].isIntersecting;
          visible ? lance() : arrete();
        }).observe(boite);
      }
      document.addEventListener('visibilitychange', function () {
        document.hidden ? arrete() : lance();
      });
      lance();
    }

    // La neige : quelques flocons dessinés sur un canevas, arrêtés hors de l'écran et quand la page est cachée.
    function neige(zone) {
      var toile = document.createElement('canvas');
      toile.className = 'noel-neige';
      toile.setAttribute('aria-hidden', 'true');
      zone.appendChild(toile);
      var ctx = toile.getContext('2d');
      if (!ctx) return;
      var nombre = matchMedia('(max-width: 760px)').matches ? 24 : 60;
      var flocons = [];
      var w = 0, h = 0, teinte = '#fff', image = 0, avant = 0, visible = true;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      function mesure() {
        var r = toile.getBoundingClientRect();
        w = r.width;
        h = r.height;
        toile.width = Math.round(w * dpr);
        toile.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        teinte = getComputedStyle(toile).color;
      }
      function flocon(enHaut) {
        return { x: Math.random() * w, y: enHaut ? -8 : Math.random() * h, r: 1.2 + Math.random() * 2.6, v: 0.25 + Math.random() * 0.55, p: Math.random() * 6.28, a: 0.35 + Math.random() * 0.5, e: Math.random() < 0.35, t: Math.random() * 1.05 };
      }
      mesure();
      for (var i = 0; i < nombre; i++) flocons.push(flocon(false));
      function dessine(maintenant) {
        image = 0;
        var pas = avant ? Math.min((maintenant - avant) / 16.7, 3) : 1;
        avant = maintenant;
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = ctx.strokeStyle = teinte;
        ctx.lineWidth = 1.3;
        ctx.lineCap = 'round';
        for (var j = 0; j < flocons.length; j++) {
          var f = flocons[j];
          f.y += f.v * pas;
          f.p += 0.012 * pas;
          f.x += Math.sin(f.p) * 0.35 * pas;
          if (f.y > h + 6) flocons[j] = f = flocon(true);
          ctx.globalAlpha = f.a;
          ctx.beginPath();
          if (f.e) {
            // Un vrai flocon : trois traits qui se croisent, qui tournent doucement en tombant.
            f.t += 0.006 * pas;
            var l = f.r * 2.4;
            for (var k = 0; k < 3; k++) {
              var an = f.t + k * 1.0472;
              ctx.moveTo(f.x - Math.cos(an) * l, f.y - Math.sin(an) * l);
              ctx.lineTo(f.x + Math.cos(an) * l, f.y + Math.sin(an) * l);
            }
            ctx.stroke();
          } else {
            ctx.arc(f.x, f.y, f.r, 0, 6.2832);
            ctx.fill();
          }
        }
        ctx.globalAlpha = 1;
        lance();
      }
      function lance() {
        if (!image && visible && !document.hidden) image = requestAnimationFrame(dessine);
      }
      function arrete() {
        if (image) cancelAnimationFrame(image);
        image = 0;
        avant = 0;
      }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          visible = e[0].isIntersecting;
          visible ? lance() : arrete();
        }).observe(zone);
      }
      document.addEventListener('visibilitychange', function () {
        document.hidden ? arrete() : lance();
      });
      var attente = 0;
      window.addEventListener('resize', function () {
        clearTimeout(attente);
        attente = setTimeout(mesure, 150);
      });
      // Le thème change : la couleur des flocons suit.
      new MutationObserver(function () {
        teinte = getComputedStyle(toile).color;
      }).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
      lance();
    }
  })();

  // ---------- Rangées de pastilles sur une seule ligne ----------
  // Les raccourcis de la page Services et les filtres des Réalisations tiennent sur une seule ligne, à toutes les
  // tailles d'écran. Quand toutes les pastilles ne tiennent pas, la rangée défile : au doigt, au pavé tactile, en la
  // faisant glisser avec la souris, ou avec les deux flèches rondes qui apparaissent du côté où il reste des pastilles.
  (function () {
    var rangees = document.querySelectorAll('.jump, .filters');
    if (!rangees.length) return;
    var fleche = function (sens) {
      return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="' +
        (sens < 0 ? 'M14.5 6l-6 6 6 6' : 'M9.5 6l6 6-6 6') +
        '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    };
    var fr = (document.documentElement.lang || 'fr').indexOf('en') !== 0;
    [].forEach.call(rangees, function (rangee) {
      var cadre = document.createElement('div');
      cadre.className = 'row-scroll' + (rangee.classList.contains('jump') ? ' is-jump' : ' is-filters');
      rangee.parentNode.insertBefore(cadre, rangee);
      cadre.appendChild(rangee);
      var boutons = [-1, 1].map(function (sens) {
        var b = document.createElement('button');
        b.type = 'button';
        b.className = 'row-arrow ' + (sens < 0 ? 'prev' : 'next');
        b.tabIndex = -1;
        b.setAttribute('aria-hidden', 'true');
        b.title = sens < 0 ? (fr ? 'Précédent' : 'Previous') : fr ? 'Suivant' : 'Next';
        b.innerHTML = fleche(sens);
        b.addEventListener('click', function () {
          rangee.scrollBy({ left: sens * Math.max(160, rangee.clientWidth * 0.7), behavior: still ? 'auto' : 'smooth' });
        });
        cadre.appendChild(b);
        return b;
      });
      var etat = function () {
        var reste = rangee.scrollWidth - rangee.clientWidth;
        cadre.classList.toggle('can-prev', reste > 2 && rangee.scrollLeft > 2);
        cadre.classList.toggle('can-next', reste > 2 && rangee.scrollLeft < reste - 2);
      };
      rangee.addEventListener('scroll', etat, { passive: true });
      if ('ResizeObserver' in window) new ResizeObserver(etat).observe(rangee);
      window.addEventListener('load', etat);
      etat();

      // Faire glisser la rangée avec la souris. Un glisser de plus de 5 px n'ouvre pas la pastille lâchée.
      var depart = null, glisse = false;
      rangee.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0 || rangee.scrollWidth <= rangee.clientWidth) return;
        depart = { x: e.clientX, gauche: rangee.scrollLeft };
        glisse = false;
      });
      window.addEventListener('pointermove', function (e) {
        if (!depart) return;
        var dx = e.clientX - depart.x;
        if (!glisse && Math.abs(dx) > 5) {
          glisse = true;
          cadre.classList.add('is-dragging');
        }
        if (glisse) rangee.scrollLeft = depart.gauche - dx;
      });
      window.addEventListener('pointerup', function () {
        if (!depart) return;
        depart = null;
        cadre.classList.remove('is-dragging');
        if (glisse) setTimeout(function () { glisse = false; }, 0);
      });
      rangee.addEventListener('click', function (e) {
        if (glisse) {
          e.preventDefault();
          e.stopPropagation();
        }
      }, true);
      rangee.addEventListener('dragstart', function (e) { e.preventDefault(); });
    });
  })();

  // Le script est allé jusqu'au bout : le filet de sécurité du <head> ne retirera pas « js ».
  root.classList.add('anim-ok');
})();
