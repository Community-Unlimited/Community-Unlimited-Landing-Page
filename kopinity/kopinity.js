/* ------------------------------------------------------------------
   KOPINITY progressive hydration & interaction layer.
   Every page ships complete static HTML so it renders instantly and
   works with JS disabled. On load this fetches /content.json and
   applies any updates published via /admin while QR URLs stay stable.
   ------------------------------------------------------------------ */
(function(){
  var b = document.getElementById('burger'), n = document.getElementById('nav');
  if(b && n){
    b.addEventListener('click', function(){
      var o = n.getAttribute('data-open') === 'true';
      n.setAttribute('data-open', String(!o));
      b.setAttribute('aria-expanded', String(!o));
      b.setAttribute('aria-label', !o ? 'Hide menu' : 'Show menu');
    });
    n.addEventListener('click', function(e){
      if(e.target.tagName === 'A' && window.matchMedia('(max-width:860px)').matches){
        n.setAttribute('data-open', 'false');
        b.setAttribute('aria-expanded', 'false');
      }
    });
  }

  var kbar = document.querySelector('.kbar__in');
  var activeTab = kbar && kbar.querySelector('.kbar__tab[aria-current="page"]');
  if(kbar && activeTab && !window.matchMedia('(prefers-reduced-motion: reduce)').matches){
    var targetLeft = activeTab.offsetLeft - (kbar.clientWidth / 2) + (activeTab.clientWidth / 2);
    if(targetLeft > 0) kbar.scrollLeft = targetLeft;
  }

  function reveal(){
    var items = [].slice.call(document.querySelectorAll('.rise'));
    if(!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches){
      items.forEach(function(el){ el.classList.add('in'); });
      return;
    }
    var io = new IntersectionObserver(function(es){
      es.forEach(function(en){
        if(en.isIntersecting){
          var s = [].slice.call(en.target.parentNode.children);
          en.target.style.transitionDelay = (Math.min(s.indexOf(en.target), 5) * 65) + 'ms';
          en.target.classList.add('in');
          io.unobserve(en.target);
        }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: .08 });
    items.forEach(function(el){ io.observe(el); });
  }

  function get(o, path){
    return path.split('.').reduce(function(a, k){ return (a == null) ? undefined : a[k]; }, o);
  }

  function normAsset(v){
    if(!v) return v;
    if(v.charAt(0) === '/' || /^https?:\/\//i.test(v)) return v;
    return '/' + v;
  }

  function waUrl(num, msg){
    var clean = String(num || '').replace(/[^0-9]/g, '');
    if(!clean) return null;
    return 'https://wa.me/' + clean + (msg ? ('?text=' + encodeURIComponent(msg)) : '');
  }

  function hydrate(c){
    var waNum = get(c, 'kopinity.contact.whatsappNumber') || get(c, 'contact.whatsappNumber');
    var defaultWaMsg = get(c, 'kopinity.contact.whatsappMessage') || get(c, 'contact.whatsappMessage') || '';
    var telNum = get(c, 'kopinity.contact.phoneNumber') || get(c, 'contact.phoneNumber');
    var telLabel = get(c, 'kopinity.contact.phoneLabel') || get(c, 'contact.phoneLabel');

    document.querySelectorAll('[data-cu]').forEach(function(el){
      var v = get(c, el.getAttribute('data-cu'));
      if(typeof v === 'string' && v.length) el.textContent = v;
    });
    document.querySelectorAll('[data-cu-src]').forEach(function(el){
      var v = get(c, el.getAttribute('data-cu-src'));
      if(v) el.setAttribute('src', normAsset(v));
    });
    document.querySelectorAll('[data-cu-alt]').forEach(function(el){
      var v = get(c, el.getAttribute('data-cu-alt'));
      if(v) el.setAttribute('alt', v);
    });
    document.querySelectorAll('[data-cu-href]').forEach(function(el){
      var v = get(c, el.getAttribute('data-cu-href'));
      if(v) el.setAttribute('href', v);
    });

    if(waNum){
      document.querySelectorAll('[data-cu-wa]').forEach(function(el){
        var msgPath = el.getAttribute('data-cu-wa-msg');
        var msg = (msgPath && get(c, msgPath)) || defaultWaMsg;
        var href = waUrl(waNum, msg);
        if(href) el.setAttribute('href', href);
      });
    }
    if(telNum){
      document.querySelectorAll('[data-cu-tel]').forEach(function(el){
        el.setAttribute('href', 'tel:' + String(telNum).replace(/\s/g, ''));
      });
    }
    if(telLabel){
      document.querySelectorAll('[data-cu-tel-label]').forEach(function(el){
        el.textContent = telLabel;
      });
    }

    document.querySelectorAll('[data-cu-list]').forEach(function(host){
      var path = host.getAttribute('data-cu-list');
      var rows = get(c, path);
      var tpl = document.querySelector('[data-cu-tpl="' + path + '"]');
      if(!Array.isArray(rows) || !rows.length || !tpl) return;
      host.textContent = '';
      rows.forEach(function(row, i){
        var node = tpl.content.firstElementChild.cloneNode(true);
        var targets = [].slice.call(node.querySelectorAll('[data-i]'));
        if(node.hasAttribute('data-i')) targets.unshift(node);
        targets.forEach(function(el){
          var key = el.getAttribute('data-i');
          if(key === '_n'){ el.textContent = String(i + 1); return; }
          if(key === '_n02'){ el.textContent = (i < 9 ? '0' : '') + String(i + 1); return; }
          if(key.charAt(0) === '@'){
            var src = row[key.slice(1)];
            if(src) el.setAttribute('src', normAsset(src));
            return;
          }
          if(row[key] != null) el.textContent = row[key];
        });
        node.querySelectorAll('[data-i-alt]').forEach(function(el){
          var k = el.getAttribute('data-i-alt');
          if(row[k]) el.setAttribute('alt', row[k]);
        });
        node.querySelectorAll('[data-i-wa-tier]').forEach(function(el){
          if(!waNum) return;
          var tierTitle = row[el.getAttribute('data-i-wa-tier')] || 'KOPINITY';
          var href = waUrl(waNum, 'Hi KOPINITY, I would like to support as a ' + tierTitle + '!');
          if(href) el.setAttribute('href', href);
        });
        node.querySelectorAll('[data-i-wa-msg]').forEach(function(el){
          if(!waNum) return;
          var msg = row[el.getAttribute('data-i-wa-msg')] || defaultWaMsg;
          var href = waUrl(waNum, msg);
          if(href) el.setAttribute('href', href);
        });
        node.querySelectorAll('[data-i-if]').forEach(function(el){
          var k = el.getAttribute('data-i-if');
          if(!row[k] || !String(row[k]).trim()) el.remove();
        });
        host.appendChild(node);
      });
    });
  }

  fetch('/content.json', { cache: 'no-store' })
    .then(function(r){ if(!r.ok) throw 0; return r.json(); })
    .then(hydrate)
    .catch(function(){ /* keep static markup */ })
    .finally(reveal);
})();
