// =============================================================================
// AgentShift · réservation d’un appel de 45 minutes
// Repris de l’ancien accueil (classique.html) : créneaux et réservation par
// Google Apps Script, fuseau du visiteur, diagnostic du configurateur joint.
// =============================================================================
  // ============ BOOKING WIDGET ============
  (function() {
    'use strict';

    // IMPORTANT: Remplace par l'URL de ton Google Apps Script déployé
    const APPS_SCRIPT_URL = 'https://script.google.com/macros/s/AKfycbw4nKun5pMdGDx8A78H8XkYuc7TGUX9njBnRgO-PUEWfvbwQJ_ny9jpUORwP2ZY4Q5Ebw/exec';

    const LABELS = {
      fr: {
        loading: 'Chargement des disponibilités…',
        noSlots: 'Aucun créneau disponible pour cette date.',
        noDays: 'Aucune disponibilité dans les prochains jours. Écrivez-moi à contact@agentshift.pro.',
        continue: 'Continuer', back: 'Retour', confirm: 'Confirmer',
        sending: 'Réservation…',
        name: 'Votre nom', email: 'Email', company: 'Entreprise', size: 'Effectif', choose: 'Choisir',
        message: 'Un mot sur votre besoin (optionnel)',
        namePh: 'Prénom Nom', emailPh: 'vous@entreprise.com',
        companyPh: 'Nom de votre entreprise',
        messagePh: 'Votre contexte en deux phrases',
        sizeOptions: ['1-5','6-20','21-50','51-100','100+'],
        confirmTitle: 'C\u2019est confirmé',
        confirmText: 'Vous allez recevoir une invitation Google Calendar à l\u2019adresse indiquée.',
        errorTitle: 'Impossible de charger les disponibilités',
        errorRetry: 'Réessayer',
        errorBook: 'Erreur lors de la réservation. Veuillez réessayer.',
        recapAt: 'à'
      },
      en: {
        loading: 'Loading availability...',
        noSlots: 'No slots available for this date.',
        noDays: 'No availability in the coming days. Contact us directly.',
        continue: 'Continue', back: 'Back', confirm: 'Confirm',
        sending: 'Booking...',
        name: 'Your name', email: 'Email', company: 'Company', size: 'Team size', choose: 'Select',
        message: 'Tell us about your needs (optional)',
        namePh: 'First Last', emailPh: 'you@company.com',
        companyPh: 'Company name',
        messagePh: 'Briefly describe your context...',
        sizeOptions: ['1-5','6-20','21-50','51-100','100+'],
        confirmTitle: 'You\u2019re all set!',
        confirmText: 'A Google Calendar invite has been sent to your email. See you soon!',
        errorTitle: 'Could not load availability',
        errorRetry: 'Retry',
        errorBook: 'Booking failed. Please try again.',
        recapAt: 'at'
      }
    };

    let lang = 'fr';
    let slotsData = [];
    let selectedDateIdx = null;
    let selectedSlot = null;
    let step = 1;

    const L = () => LABELS[lang];

    // ---- Fuseau du visiteur ----
    // Les créneaux arrivent en heure universelle (start, end). On les regroupe
    // et on les affiche dans le fuseau de la ville choisie ; le serveur garde
    // ses horaires (heure de Nice) et vérifie le créneau à la réservation.
    const TZ_NICE = 'Europe/Paris';
    const TZ_HEURE_MIN = 7, TZ_HEURE_MAX = 21;   // plage décente chez le visiteur
    const TZ_LABELS = {
      fr: {
        city: 'Votre ville la plus proche',
        same: 'Même heure qu’à Nice, où je suis.',
        shown: 'Heures affichées pour {v}. Je suis à Nice.',
        atNice: 'À Nice : ',
        none: 'Aucun créneau entre 7 h et 21 h à votre heure dans les quatre prochaines semaines. Écrivez-moi à contact@agentshift.pro.'
      },
      en: {
        city: 'Your nearest city',
        same: 'Same time as Nice, where I am based.',
        shown: 'Times shown for {v}. I am based in Nice.',
        atNice: 'In Nice: ',
        none: 'No slot between 7am and 9pm your time in the next four weeks. Write to me at contact@agentshift.pro.'
      }
    };
    const TZ_VILLES = [
      ['Nice', 'Nice', 'Europe/Paris'],
      ['Paris', 'Paris', 'Europe/Paris'],
      ['Monaco', 'Monaco', 'Europe/Monaco'],
      ['Turin', 'Turin', 'Europe/Rome'],
      ['Milan', 'Milan', 'Europe/Rome'],
      ['Rome', 'Rome', 'Europe/Rome'],
      ['Genève', 'Geneva', 'Europe/Zurich'],
      ['Zurich', 'Zurich', 'Europe/Zurich'],
      ['Bruxelles', 'Brussels', 'Europe/Brussels'],
      ['Luxembourg', 'Luxembourg', 'Europe/Luxembourg'],
      ['Amsterdam', 'Amsterdam', 'Europe/Amsterdam'],
      ['Berlin', 'Berlin', 'Europe/Berlin'],
      ['Munich', 'Munich', 'Europe/Berlin'],
      ['Vienne', 'Vienna', 'Europe/Vienna'],
      ['Madrid', 'Madrid', 'Europe/Madrid'],
      ['Barcelone', 'Barcelona', 'Europe/Madrid'],
      ['Lisbonne', 'Lisbon', 'Europe/Lisbon'],
      ['Londres', 'London', 'Europe/London'],
      ['Dublin', 'Dublin', 'Europe/Dublin'],
      ['Copenhague', 'Copenhagen', 'Europe/Copenhagen'],
      ['Stockholm', 'Stockholm', 'Europe/Stockholm'],
      ['Oslo', 'Oslo', 'Europe/Oslo'],
      ['Varsovie', 'Warsaw', 'Europe/Warsaw'],
      ['Prague', 'Prague', 'Europe/Prague'],
      ['Helsinki', 'Helsinki', 'Europe/Helsinki'],
      ['Athènes', 'Athens', 'Europe/Athens'],
      ['Bucarest', 'Bucharest', 'Europe/Bucharest'],
      ['Istanbul', 'Istanbul', 'Europe/Istanbul'],
      ['Casablanca', 'Casablanca', 'Africa/Casablanca'],
      ['Alger', 'Algiers', 'Africa/Algiers'],
      ['Tunis', 'Tunis', 'Africa/Tunis'],
      ['Dakar', 'Dakar', 'Africa/Dakar'],
      ['Abidjan', 'Abidjan', 'Africa/Abidjan'],
      ['Le Caire', 'Cairo', 'Africa/Cairo'],
      ['Johannesburg', 'Johannesburg', 'Africa/Johannesburg'],
      ['Dubaï', 'Dubai', 'Asia/Dubai'],
      ['Riyad', 'Riyadh', 'Asia/Riyadh'],
      ['Mumbai', 'Mumbai', 'Asia/Kolkata'],
      ['Singapour', 'Singapore', 'Asia/Singapore'],
      ['Hong Kong', 'Hong Kong', 'Asia/Hong_Kong'],
      ['Shanghai', 'Shanghai', 'Asia/Shanghai'],
      ['Tokyo', 'Tokyo', 'Asia/Tokyo'],
      ['Sydney', 'Sydney', 'Australia/Sydney'],
      ['Montréal', 'Montreal', 'America/Toronto'],
      ['Toronto', 'Toronto', 'America/Toronto'],
      ['New York', 'New York', 'America/New_York'],
      ['Chicago', 'Chicago', 'America/Chicago'],
      ['Mexico', 'Mexico City', 'America/Mexico_City'],
      ['Los Angeles', 'Los Angeles', 'America/Los_Angeles'],
      ['São Paulo', 'São Paulo', 'America/Sao_Paulo']
    ];
    const TL = () => TZ_LABELS[lang];
    const loc = () => (lang === 'fr' ? 'fr-FR' : 'en-US');

    function tzValide(tz) {
      try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; }
    }
    // Décalage en minutes d'un fuseau par rapport à l'heure universelle, à une date donnée.
    function tzDecalage(tz, date) {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(date).forEach(function(x) { p[x.type] = x.value; });
      return (Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute) - Math.floor(date.getTime() / 60000) * 60000) / 60000;
    }
    function tzParts(date, tz) {
      var p = {};
      new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23',
        year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
        .formatToParts(date).forEach(function(x) { p[x.type] = x.value; });
      return { jour: p.year + '-' + p.month + '-' + p.day, minutes: (+p.hour) * 60 + (+p.minute) };
    }
    function tzHeure(date, tz) {
      return date.toLocaleTimeString(loc(), { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    }
    function tzPlage(s, tz) {
      return tzHeure(new Date(s.start), tz) + ' – ' + tzHeure(new Date(s.end), tz);
    }
    function tzDate(date, tz, opts) {
      return date.toLocaleDateString(loc(), Object.assign({ timeZone: tz }, opts)).replace('.', '');
    }

    // Ville de départ : choix mémorisé, sinon fuseau du navigateur, sinon Nice.
    function tzVilleDepart() {
      try {
        var m = localStorage.getItem('agentshift_ville');
        var memo = TZ_VILLES.findIndex(function(v) { return v[0] === m; });
        if (memo >= 0) return memo;
      } catch (e) {}
      var nav = '';
      try { nav = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
      if (!nav || !tzValide(nav)) return 0;
      var exact = TZ_VILLES.findIndex(function(v) { return v[2] === nav; });
      if (exact >= 0) return exact;
      // Fuseau absent de la liste : ville du même continent et du même décalage,
      // sinon n'importe quelle ville du même décalage, sinon le fuseau lui-même.
      var maintenant = new Date(), dec = tzDecalage(nav, maintenant), cont = nav.split('/')[0];
      var meme = TZ_VILLES.map(function(v, i) { return i; })
        .filter(function(i) { return tzDecalage(TZ_VILLES[i][2], maintenant) === dec; });
      var proche = meme.find(function(i) { return TZ_VILLES[i][2].split('/')[0] === cont; });
      if (proche !== undefined) return proche;
      if (meme.length) return meme[0];
      var nom = nav.split('/').pop().replace(/_/g, ' ');
      TZ_VILLES.push([nom, nom, nav]);
      return TZ_VILLES.length - 1;
    }
    let villeIdx = tzVilleDepart();
    const tzCourant = () => TZ_VILLES[villeIdx][2];

    // Créneaux regroupés par jour du visiteur, nuit du visiteur retirée.
    function vueCreneaux() {
      var tz = tzCourant(), jours = [], parJour = {};
      slotsData.forEach(function(d) {
        d.slots.forEach(function(s) {
          var a = tzParts(new Date(s.start), tz), b = tzParts(new Date(s.end), tz);
          if (a.minutes < TZ_HEURE_MIN * 60 || b.jour !== a.jour || b.minutes > TZ_HEURE_MAX * 60) return;
          if (!parJour[a.jour]) { parJour[a.jour] = []; jours.push(a.jour); }
          parJour[a.jour].push({ start: s.start, end: s.end, display: tzPlage(s, tz) });
        });
      });
      jours.sort();
      return jours.map(function(j) { return { jour: j, slots: parJour[j] }; });
    }

    function memeHeureQueNice(date) {
      return tzDecalage(tzCourant(), date) === tzDecalage(TZ_NICE, date);
    }

    function champVilleHTML() {
      var options = TZ_VILLES.map(function(v, i) {
        return '<option value="' + i + '"' + (i === villeIdx ? ' selected' : '') + '>' + (lang === 'fr' ? v[0] : v[1]) + '</option>';
      }).join('');
      var nom = TZ_VILLES[villeIdx][lang === 'fr' ? 0 : 1];
      var note = memeHeureQueNice(new Date()) ? TL().same : TL().shown.replace('{v}', nom);
      return '<div class="booking-field booking-tz"><label for="bkVille">' + TL().city + '</label>' +
        '<select id="bkVille" autocomplete="off">' + options + '</select>' +
        '<span class="booking-tz-note">' + note + '</span></div>';
    }

    function brancherChampVille() {
      var sel = document.getElementById('bkVille');
      if (!sel) return;
      sel.addEventListener('change', function() {
        villeIdx = +sel.value;
        try { localStorage.setItem('agentshift_ville', TZ_VILLES[villeIdx][0]); } catch (e) {}
        selectedDateIdx = 0;
        renderStep1();
      });
    }

    // Date et heure du créneau à l'heure du visiteur, plus l'heure de Nice si elle diffère.
    function resumeCreneau(s) {
      var d = new Date(s.start), tz = tzCourant();
      var html = '<strong>' + tzDate(d, tz, { weekday: 'long', day: 'numeric', month: 'long' }) + '</strong> ' +
        L().recapAt + ' <strong>' + tzPlage(s, tz) + '</strong>';
      if (!memeHeureQueNice(d)) {
        html += '<span class="booking-tz-nice">' + TL().atNice +
          tzDate(d, TZ_NICE, { weekday: 'long', day: 'numeric', month: 'long' }) + ', ' + tzPlage(s, TZ_NICE) + '</span>';
      }
      return html;
    }
    const body = document.getElementById('bookingBody');
    const actions = document.getElementById('bookingActions');
    const btnNext = document.getElementById('btnNext');
    const btnBack = document.getElementById('btnBack');
    const steps = [document.getElementById('step1'), document.getElementById('step2'), document.getElementById('step3')];

    async function fetchSlots() {
      const res = await fetch(APPS_SCRIPT_URL + '?action=slots&origin=' + encodeURIComponent(window.location.origin));
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data.slots;
    }

    async function submitBooking(bd) {
      const params = new URLSearchParams({
        action: 'book',
        origin: window.location.origin,
        start: bd.start,
        name: bd.name,
        email: bd.email,
        company: bd.company || '',
        size: bd.size || '',
        message: bd.message || ''
      });
      const res = await fetch(APPS_SCRIPT_URL + '?' + params.toString());
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      return data;
    }

    function updateSteps() {
      steps.forEach((s,i) => {
        s.className = 'booking-step';
        if (i+1 < step) s.classList.add('done');
        if (i+1 === step) s.classList.add('active');
      });
    }

    function renderLoading() {
      body.innerHTML = '<div class="booking-loading"><div class="booking-spinner"></div><span>' + L().loading + '</span></div>';
      actions.style.display = 'none';
    }

    function renderError(msg) {
      body.innerHTML = '<div class="booking-error"><p>' + (msg || L().errorTitle) + '</p><button class="booking-btn booking-btn-gold" onclick="window._bookingInit()">' + L().errorRetry + '</button></div>';
      actions.style.display = 'none';
    }

    function renderStep1() {
      step = 1; updateSteps(); selectedSlot = null;
      if (!slotsData.length) {
        body.innerHTML = '<div class="booking-no-slots">' + L().noDays + '</div>';
        actions.style.display = 'none'; return;
      }
      var vue = vueCreneaux();
      if (!vue.length) {
        body.innerHTML = champVilleHTML() + '<div class="booking-no-slots">' + TL().none + '</div>';
        brancherChampVille();
        actions.style.display = 'none'; return;
      }
      if (selectedDateIdx === null || selectedDateIdx >= vue.length) selectedDateIdx = 0;
      var tz = tzCourant();

      var datesHTML = vue.map(function(d, i) {
        var date = new Date(d.slots[0].start);
        var sel = i === selectedDateIdx ? 'selected' : '';
        return '<button class="booking-date-btn ' + sel + '" data-idx="' + i + '">' +
          '<span class="weekday">' + tzDate(date, tz, {weekday:'short'}) + '</span>' +
          '<span class="day">' + tzDate(date, tz, {day:'numeric'}) + '</span>' +
          '<span class="month">' + tzDate(date, tz, {month:'short'}) + '</span></button>';
      }).join('');

      var daySlots = vue[selectedDateIdx].slots;
      var timesHTML = daySlots.length > 0
        ? daySlots.map(function(s) {
            return '<button class="booking-time-btn" data-start="' + s.start + '">' + s.display + '</button>';
          }).join('')
        : '<div class="booking-no-slots">' + L().noSlots + '</div>';

      body.innerHTML = champVilleHTML() + '<div class="booking-dates">' + datesHTML + '</div><div class="booking-times">' + timesHTML + '</div>';
      brancherChampVille();

      body.querySelectorAll('.booking-date-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
          selectedDateIdx = parseInt(btn.dataset.idx); renderStep1();
        });
      });
      body.querySelectorAll('.booking-time-btn').forEach(function(btn) {
        btn.addEventListener('click', function() {
          body.querySelectorAll('.booking-time-btn').forEach(function(b) { b.classList.remove('selected'); });
          btn.classList.add('selected');
          selectedSlot = daySlots.find(function(s) { return s.start === btn.dataset.start; });
          btnNext.disabled = false;
        });
      });

      actions.style.display = 'flex';
      btnBack.style.display = 'none';
      btnNext.textContent = L().continue;
      btnNext.disabled = true;
    }

    function renderStep2() {
      step = 2; updateSteps();
      body.innerHTML =
        '<div class="booking-recap">' +
          '<span class="booking-recap-text">' + resumeCreneau(selectedSlot) + '</span>' +
        '</div>' +
        '<form class="booking-form" id="bookingForm" autocomplete="on">' +
          '<div class="booking-row">' +
            '<div class="booking-field"><label>' + L().name + ' *</label><input type="text" id="bkName" required placeholder="' + L().namePh + '" autocomplete="name"></div>' +
            '<div class="booking-field"><label>' + L().email + ' *</label><input type="email" id="bkEmail" required placeholder="' + L().emailPh + '" autocomplete="email"></div>' +
          '</div>' +
          '<div class="booking-row">' +
            '<div class="booking-field"><label>' + L().company + '</label><input type="text" id="bkCompany" placeholder="' + L().companyPh + '" autocomplete="organization"></div>' +
            '<div class="booking-field"><label>' + L().size + '</label><select id="bkSize"><option value="">' + L().choose + '</option>' + L().sizeOptions.map(function(o) { return '<option value="' + o + '">' + o + '</option>'; }).join('') + '</select></div>' +
          '</div>' +
          '<div class="booking-field"><label>' + L().message + '</label><textarea id="bkMessage" rows="2" placeholder="' + L().messagePh + '"></textarea></div>' +
        '</form>';

      actions.style.display = 'flex';
      btnBack.style.display = '';
      btnBack.textContent = L().back;
      btnNext.textContent = L().confirm;
      btnNext.disabled = false;

      var nameInput = document.getElementById('bkName');
      var emailInput = document.getElementById('bkEmail');
      var checkValid = function() {
        btnNext.disabled = !(nameInput.value.trim() && emailInput.value.trim() && emailInput.validity.valid);
      };
      nameInput.addEventListener('input', checkValid);
      emailInput.addEventListener('input', checkValid);
      checkValid();
    }

    function renderStep3(result) {
      step = 3; updateSteps();
      body.innerHTML =
        '<div class="booking-confirmation">' +
          '<div class="booking-confirmation-icon">&#10003;</div>' +
          '<h4>' + L().confirmTitle + '</h4>' +
          '<div class="booking-conf-details">' + resumeCreneau(selectedSlot) + '</div>' +
          '<p>' + L().confirmText + '</p>' +
        '</div>';
      actions.style.display = 'none';
    }

    btnNext.addEventListener('click', async function() {
      if (step === 1 && selectedSlot) { renderStep2(); }
      else if (step === 2) {
        var bd = {
          start: selectedSlot.start,
          name: document.getElementById('bkName').value.trim(),
          email: document.getElementById('bkEmail').value.trim(),
          company: document.getElementById('bkCompany').value.trim(),
          size: document.getElementById('bkSize').value,
          message: document.getElementById('bkMessage').value.trim()
        };
        btnNext.disabled = true; btnNext.textContent = L().sending;
        try {
          var result = await submitBooking(bd);
          renderStep3(result);
        } catch(e) {
          alert(L().errorBook + '\n' + e.message);
          btnNext.disabled = false; btnNext.textContent = L().confirm;
        }
      }
    });

    btnBack.addEventListener('click', function() { if (step === 2) renderStep1(); });

    async function init() {
      renderLoading();
      try { slotsData = await fetchSlots(); renderStep1(); }
      catch(e) { renderError(); }
    }

    window._bookingInit = init;
    window._bookingSetLang = function(l) {
      lang = l;
      if (slotsData.length > 0) renderStep1(); else init();
    };

    init();
  })();

/* Diagnostic du configurateur : joint au champ message du formulaire de rendez-vous. */
(function () {
  var KEY = 'agentshift-diagnostic', diag = null;
  try { diag = localStorage.getItem(KEY); } catch (e) {}
  if (!diag) return;
  function fill() {
    var t = document.getElementById('bkMessage');
    if (!t || t.getAttribute('data-diag')) return;
    t.value = diag + (t.value ? '\n\n' + t.value : '');
    t.rows = 7;
    t.setAttribute('data-diag', '1');
    var n = document.createElement('p');
    n.textContent = 'Votre diagnostic du configurateur est joint à la demande. Vous pouvez le compléter.';
    n.style.cssText = 'margin:6px 0 0;font-size:0.8rem;color:var(--gold, #C9A84C);';
    t.parentNode.appendChild(n);
  }
  var b = document.getElementById('bookingBody');
  if (b && window.MutationObserver) new MutationObserver(fill).observe(b, { childList: true, subtree: true });
  document.addEventListener('submit', function (e) {
    if (e.target && e.target.id === 'bookingForm') { try { localStorage.removeItem(KEY); } catch (x) {} }
  }, true);
  fill();
  // Le site revient en haut au chargement : on descend au formulaire une fois la page prête.
  if (location.hash === '#contact') {
    window.addEventListener('load', function () {
      setTimeout(function () { var c = document.getElementById('contact'); if (c) c.scrollIntoView({ behavior: 'smooth' }); }, 400);
    });
  }
})();
