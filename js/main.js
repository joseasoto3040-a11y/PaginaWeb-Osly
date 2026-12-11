document.addEventListener('click', function(e) {
  var anchor = e.target.closest('a[href^="#"]');
  if (anchor) {
    var targetHref = anchor.getAttribute('href');
    if (targetHref && targetHref.length > 1) {
      var targetId = targetHref.slice(1);
      var targetEl = document.getElementById(targetId);
      if (targetEl && targetEl.tagName.toLowerCase() === 'details') {
        targetEl.open = true;
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
      var navDrop = document.getElementById('navDropdownMenu');
      if (navDrop && !navDrop.contains(anchor)) {
        navDrop.removeAttribute('open');
      }
    }
  }
  if (e.target.closest('#btnExpandAll')) {
    document.querySelectorAll('section#carta details.m').forEach(function(d) { d.open = true; });
  }
  if (e.target.closest('#btnCollapseAll')) {
    document.querySelectorAll('section#carta details.m').forEach(function(d) { d.open = false; });
  }
  var navDropdown = document.getElementById('navDropdownMenu');
  if (navDropdown && navDropdown.hasAttribute('open') && !navDropdown.contains(e.target)) {
    navDropdown.removeAttribute('open');
  }
});

// Imágenes de los artículos: si el archivo existe se muestra la foto,
// si no, se deja el recuadro vacío (sin ícono de imagen rota).
(function () {
  document.querySelectorAll('.item-img img').forEach(function (img) {
    var box = img.parentElement;
    function ok()  { box.classList.add('has-img'); }
    function bad() { box.classList.add('no-img'); }
    if (img.complete) { (img.naturalWidth > 0) ? ok() : bad(); }
    else { img.addEventListener('load', ok); img.addEventListener('error', bad); }
  });
})();

// ==========================================
// MÓDULO DE CARRITO Y PEDIDOS MULTI-PRODUCTO (OSLY)
// ==========================================
(function() {
  var RESTAURANT_WA = '573127848305';
  var CART_STORAGE_KEY = 'osly_cart_items';

  // Estado del Carrito
  var cart = [];
  var tempDish = {
    name: '',
    priceStr: '',
    rawPriceNum: 0,
    qty: 1,
    category: '',
    desc: '',
    imageSrc: '',
    hasImg: false
  };

  // Elementos DOM - Modal de Personalización de Plato
  var customDishModal = document.getElementById('customDishModal');
  var customModalTitle = document.getElementById('customDishModalTitle');
  var customModalCategory = document.getElementById('customDishCategory');
  var customModalDesc = document.getElementById('customDishDesc');
  var customModalPrice = document.getElementById('customDishPrice');
  var customModalImg = document.getElementById('customDishImg');
  var customModalImgPlaceholder = document.getElementById('customDishImgPlaceholder');
  var customQtyVal = document.getElementById('customQtyVal');
  var customDishSubtotal = document.getElementById('customDishSubtotal');
  var btnCustomQtyMinus = document.getElementById('btnCustomQtyMinus');
  var btnCustomQtyPlus = document.getElementById('btnCustomQtyPlus');
  var btnCloseCustomModal = document.getElementById('btnCloseCustomDishModal');
  var btnCancelCustomDish = document.getElementById('btnCancelCustomDish');
  var customDishForm = document.getElementById('customDishForm');
  var customIngredients = document.getElementById('customIngredients');
  var btnAddToCartText = document.getElementById('btnAddToCartText');
  var sauceGroup = document.getElementById('sauceGroup');

  // Elementos DOM - Modal del Carrito
  var cartModal = document.getElementById('cartModal');
  var btnCloseCartModal = document.getElementById('btnCloseCartModal');
  var btnContinueShopping = document.getElementById('btnContinueShopping');
  var cartItemsList = document.getElementById('cartItemsList');
  var cartHeaderCount = document.getElementById('cartHeaderCount');
  var cartTotalAmount = document.getElementById('cartTotalAmount');
  var btnClearCart = document.getElementById('btnClearCart');
  var cartCheckoutForm = document.getElementById('cartCheckoutForm');
  var cartFormError = document.getElementById('cartFormError');
  var btnSubmitCartOrder = document.getElementById('btnSubmitCartOrder');
  var btnSubmitCartText = document.getElementById('btnSubmitCartText');
  var cartSuccessScreen = document.getElementById('cartSuccessScreen');
  var cartWaDirectLink = document.getElementById('cartWaDirectLink');

  // Elementos DOM - Formulario de Checkout
  var cartDeliveryAddressGroup = document.getElementById('cartDeliveryAddressGroup');
  var cartDeliveryLocationGroup = document.getElementById('cartDeliveryLocationGroup');
  var btnGetCurrentLocation = document.getElementById('btnGetCurrentLocation');
  var cartLocationStatus = document.getElementById('cartLocationStatus');
  var cartLocationPreview = document.getElementById('cartLocationPreview');
  var cartLocationMapFrame = document.getElementById('cartLocationMapFrame');
  var cartLocationCoords = document.getElementById('cartLocationCoords');
  var cartLocationMapsLink = document.getElementById('cartLocationMapsLink');
  var cartInputLocationRef = document.getElementById('cartLocationReference');
  var cartInputAddress = document.getElementById('cartAddress');
  var currentGeoLocation = null;
  var cartInputName = document.getElementById('cartCustomerName');
  var cartInputPhone = document.getElementById('cartCustomerPhone');
  var cartInputCashAmount = document.getElementById('cartCashAmount');
  var cartSelectTransferApp = document.getElementById('cartTransferApp');
  var cartInputOrderNotes = document.getElementById('cartOrderNotes');
  var cartPaymentEfectivoBox = document.getElementById('cartPaymentEfectivoBox');
  var cartPaymentTransferenciaBox = document.getElementById('cartPaymentTransferenciaBox');

  // Elementos DOM - Barra Flotante y Navbar
  var btnNavCart = document.getElementById('btnNavCart');
  var navCartBadge = document.getElementById('navCartBadge');
  var floatingCartBar = document.getElementById('floatingCartBar');
  var floatingCartTrigger = document.getElementById('floatingCartTrigger');
  var floatingCartCount = document.getElementById('floatingCartCount');
  var floatingCartTotal = document.getElementById('floatingCartTotal');
  var cartToast = document.getElementById('cartToast');
  var cartToastMsg = document.getElementById('cartToastMsg');

  // Enlaces rápidos en carrito
  var cartAddDrinksLink = document.getElementById('cartAddDrinksLink');
  var cartAddDessertsLink = document.getElementById('cartAddDessertsLink');
  var cartAddMoreLink = document.getElementById('cartAddMoreLink');

  // Asegurar que todos los platos tengan el botón "Ordenar"
  document.querySelectorAll('section#carta .m li').forEach(function(item) {
    var info = item.querySelector('.item-info');
    if (info && !info.querySelector('.btn-ordenar')) {
      var btnWrap = document.createElement('div');
      btnWrap.className = 'item-actions';
      btnWrap.innerHTML = '<button type="button" class="btn-ordenar"><span class="btn-ordenar-icon">🛍️</span> Ordenar</button>';
      info.appendChild(btnWrap);
    }
  });

  // Funciones de formateo y almacenamiento
  function parsePrice(priceStr) {
    if (!priceStr || priceStr.indexOf('$') === -1) return 0;
    var digits = priceStr.replace(/[^\d]/g, '');
    var num = parseInt(digits, 10);
    return isNaN(num) ? 0 : num;
  }

  function formatPrice(num) {
    return '$' + num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  function loadCart() {
    try {
      var saved = localStorage.getItem(CART_STORAGE_KEY);
      if (saved) {
        cart = JSON.parse(saved);
        if (!Array.isArray(cart)) cart = [];
        cart.forEach(function(item) {
          if (item && item.priceStr && item.priceStr.indexOf('$') === -1) {
            item.rawPriceNum = 0;
          }
        });
      }
    } catch (e) {
      cart = [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {}
  }

  function getCartCount() {
    return cart.reduce(function(acc, item) {
      return acc + (item.qty || 1);
    }, 0);
  }

  function getCartTotal() {
    return cart.reduce(function(acc, item) {
      return acc + ((item.rawPriceNum || 0) * (item.qty || 1));
    }, 0);
  }

  function hasVariablePriceInCart() {
    return cart.some(function(item) {
      return !(item.rawPriceNum > 0);
    });
  }

  function formatCartTotal(total) {
    if (hasVariablePriceInCart()) {
      return total > 0 ? formatPrice(total) + ' + según sabor' : 'El precio varía según el sabor';
    }
    return formatPrice(total);
  }

  // Cargar datos previos del cliente
  try {
    var savedName = localStorage.getItem('osly_customer_name');
    var savedPhone = localStorage.getItem('osly_customer_phone');
    var savedAddress = localStorage.getItem('osly_customer_address');
    if (savedName && cartInputName) cartInputName.value = savedName;
    if (savedPhone && cartInputPhone) cartInputPhone.value = savedPhone;
    if (savedAddress && cartInputAddress) cartInputAddress.value = savedAddress;
  } catch (e) {}

  // ==========================================
  // ACTUALIZACIÓN DE INTERFAZ DEL CARRITO
  // ==========================================
  function updateCartUI() {
    var count = getCartCount();
    var total = getCartTotal();
    var totalFormatted = formatCartTotal(total);

    // Navbar badge
    if (navCartBadge) {
      navCartBadge.textContent = count;
      if (count > 0) {
        navCartBadge.classList.add('has-items');
      } else {
        navCartBadge.classList.remove('has-items');
      }
    }

    // Barra flotante
    if (floatingCartBar) {
      if (count > 0) {
        floatingCartBar.style.display = 'block';
        if (floatingCartCount) floatingCartCount.textContent = count;
        if (floatingCartTotal) floatingCartTotal.textContent = totalFormatted;
      } else {
        floatingCartBar.style.display = 'none';
      }
    }

    // Modal Header count y Total amount
    if (cartHeaderCount) {
      cartHeaderCount.textContent = count + (count === 1 ? ' artículo' : ' artículos');
    }
    if (cartTotalAmount) {
      cartTotalAmount.textContent = totalFormatted;
    }
    if (btnSubmitCartText) {
      btnSubmitCartText.textContent = count > 0 
        ? 'Pedir todo por WhatsApp (' + totalFormatted + ')' 
        : 'Pedir por WhatsApp';
    }

    // Renderizar lista de artículos en el modal
    renderCartItemsList();
  }

  function renderCartItemsList() {
    if (!cartItemsList) return;

    if (cart.length === 0) {
      cartItemsList.innerHTML = 
        '<div class="cart-empty-state">' +
          '<div class="cart-empty-icon">🛒</div>' +
          '<h4 class="cart-empty-title">Tu carrito está vacío</h4>' +
          '<p class="cart-empty-text">Explora nuestra carta y agrega tus platos y bebidas favoritos para realizar tu pedido.</p>' +
          '<a href="#carta" class="btn-explore-menu" id="btnCartEmptyExplore">Ver la carta</a>' +
        '</div>';
      
      var btnExplore = document.getElementById('btnCartEmptyExplore');
      if (btnExplore) {
        btnExplore.addEventListener('click', function() {
          closeCartModal();
        });
      }
      return;
    }

    var html = '';
    cart.forEach(function(item, idx) {
      var isVariablePrice = !(item.rawPriceNum > 0);
      var unitPriceLabel = isVariablePrice
        ? 'El precio varía según el sabor (' + escapeHtml(item.priceStr) + ')'
        : escapeHtml(item.priceStr) + ' c/u';
      var itemSubtotal = !isVariablePrice
        ? formatPrice(item.rawPriceNum * item.qty)
        : 'Según el sabor' + (item.qty > 1 ? ' (x' + item.qty + ')' : '');

      var chips = '';
      if (item.sauceText) {
        chips += '<span class="cart-note-chip">🥣 ' + escapeHtml(item.sauceText) + '</span>';
      }
      if (item.ingredients) {
        chips += '<span class="cart-note-chip">🥓 ' + escapeHtml(item.ingredients) + '</span>';
      }

      html += 
        '<div class="cart-item-card" data-index="' + idx + '">' +
          '<div class="cart-item-top">' +
            '<div class="cart-item-title-wrap">' +
              '<h4 class="cart-item-name">' + escapeHtml(item.name) + '</h4>' +
              '<span class="cart-item-unit-price">' + unitPriceLabel + '</span>' +
            '</div>' +
            '<button type="button" class="cart-item-remove-btn" data-action="remove" data-index="' + idx + '" title="Eliminar este artículo">🗑️</button>' +
          '</div>' +
          (chips ? '<div class="cart-item-notes">' + chips + '</div>' : '') +
          '<div class="cart-item-bottom">' +
            '<div class="order-qty-control">' +
              '<button type="button" class="order-qty-btn" data-action="qty-minus" data-index="' + idx + '" aria-label="Disminuir cantidad">−</button>' +
              '<span class="order-qty-val">' + item.qty + '</span>' +
              '<button type="button" class="order-qty-btn" data-action="qty-plus" data-index="' + idx + '" aria-label="Aumentar cantidad">+</button>' +
            '</div>' +
            '<span class="cart-item-subtotal">' + itemSubtotal + '</span>' +
          '</div>' +
        '</div>';
    });

    cartItemsList.innerHTML = html;
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // ==========================================
  // MODAL DE PERSONALIZACIÓN DEL PLATO
  // ==========================================
  function openCustomDishModal(dishEl) {
    if (dishEl.classList.contains('is-sold-out')) {
      showToast('🚫 Este artículo se encuentra agotado por el momento.');
      return;
    }
    if (typeof window.oslyIsOrderLimitReached === 'function' && window.oslyIsOrderLimitReached()) {
      var waitMsg = typeof window.oslyGetOrderWaitMessage === 'function'
        ? window.oslyGetOrderWaitMessage()
        : '⏳ Hay muchos pedidos en este momento. Por favor espera para ser atendido.';
      showToast(waitMsg);
      return;
    }
    var titleEl = dishEl.querySelector('.item-head b');
    var priceEl = dishEl.querySelector('.item-head u');
    var descEl = dishEl.querySelector('.item-info small');
    var imgEl = dishEl.querySelector('.item-img img');
    var catSection = dishEl.closest('details.m');

    var rawName = titleEl ? titleEl.textContent.trim() : 'Plato del menú';
    var cleanName = rawName.replace(/^★\s*/, '');
    var price = priceEl ? priceEl.textContent.trim() : '$0';
    var desc = descEl ? descEl.textContent.trim() : '';

    var category = 'Menú';
    if (catSection) {
      var h3 = catSection.querySelector('summary h3');
      if (h3) {
        var catClone = h3.cloneNode(true);
        var badge = catClone.querySelector('.badge-count');
        if (badge) badge.remove();
        category = catClone.textContent.trim();
      }
    }

    var hasImg = imgEl && imgEl.getAttribute('src') && !dishEl.querySelector('.item-img.no-img');

    tempDish = {
      name: cleanName,
      priceStr: price,
      rawPriceNum: parsePrice(price),
      qty: 1,
      category: category,
      desc: desc,
      imageSrc: hasImg ? imgEl.src : '',
      hasImg: !!hasImg
    };

    // Actualizar vista del modal
    if (customModalTitle) customModalTitle.textContent = cleanName;
    if (customModalCategory) customModalCategory.textContent = category;
    if (customModalPrice) {
      customModalPrice.textContent = tempDish.rawPriceNum > 0
        ? price
        : 'El precio varía según el sabor (' + price + ')';
    }
    if (customModalDesc) {
      customModalDesc.textContent = desc;
      customModalDesc.style.display = desc ? 'block' : 'none';
    }

    if (tempDish.hasImg) {
      customModalImg.src = tempDish.imageSrc;
      customModalImg.style.display = 'block';
      if (customModalImgPlaceholder) customModalImgPlaceholder.style.display = 'none';
    } else {
      customModalImg.src = '';
      customModalImg.style.display = 'none';
      if (customModalImgPlaceholder) customModalImgPlaceholder.style.display = 'inline-block';
    }

    // Reiniciar cantidad a 1
    if (customQtyVal) customQtyVal.textContent = '1';

    // Ocultar o mostrar salsas según categoría (bebidas o helados no llevan salsa tradicional)
    var isBeverageOrDessert = category.toLowerCase().indexOf('bebida') >= 0 || 
                              category.toLowerCase().indexOf('fruta') >= 0 || 
                              category.toLowerCase().indexOf('helado') >= 0;
    if (sauceGroup) {
      sauceGroup.style.display = isBeverageOrDessert ? 'none' : 'block';
    }

    // Reiniciar opciones de salsa
    var radioSauce = document.querySelector('input[name="customSauceOption"][value="salsa_aparte"]');
    if (radioSauce) radioSauce.checked = true;
    syncRadioCards('customSauceOption');

    // Reiniciar ingredientes
    if (customIngredients) customIngredients.value = '';

    updateCustomModalSubtotal();

    // Mostrar modal
    if (customDishModal) {
      customDishModal.classList.add('is-active');
      customDishModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }
  }

  function closeCustomDishModal() {
    if (customDishModal) {
      customDishModal.classList.remove('is-active');
      customDishModal.setAttribute('aria-hidden', 'true');
    }
    // Solo quitar modal-open si el carrito no está abierto
    if (!cartModal || !cartModal.classList.contains('is-active')) {
      document.body.classList.remove('modal-open');
    }
  }

  function updateCustomModalSubtotal() {
    if (customQtyVal) customQtyVal.textContent = tempDish.qty;
    var subtotalText = '';
    if (tempDish.rawPriceNum > 0) {
      subtotalText = formatPrice(tempDish.rawPriceNum * tempDish.qty);
    } else {
      subtotalText = 'El precio varía según el sabor' + (tempDish.qty > 1 ? ' (x' + tempDish.qty + ')' : '');
    }
    if (customDishSubtotal) customDishSubtotal.textContent = subtotalText;
    if (btnAddToCartText) {
      btnAddToCartText.textContent = tempDish.rawPriceNum > 0
        ? 'Añadir al pedido · ' + subtotalText
        : 'Añadir al pedido · Según sabor';
    }
  }

  // Controles de cantidad en personalización
  if (btnCustomQtyMinus) {
    btnCustomQtyMinus.addEventListener('click', function() {
      if (tempDish.qty > 1) {
        tempDish.qty--;
        updateCustomModalSubtotal();
      }
    });
  }
  if (btnCustomQtyPlus) {
    btnCustomQtyPlus.addEventListener('click', function() {
      if (tempDish.qty < 99) {
        tempDish.qty++;
        updateCustomModalSubtotal();
      }
    });
  }

  // Añadir plato al carrito desde formulario
  if (customDishForm) {
    customDishForm.addEventListener('submit', function(e) {
      e.preventDefault();

      var sauceText = '';
      if (sauceGroup && sauceGroup.style.display !== 'none') {
        var selectedSauce = document.querySelector('input[name="customSauceOption"]:checked');
        var val = selectedSauce ? selectedSauce.value : 'salsa_aparte';
        if (val === 'salsa_aparte') sauceText = 'Salsa aparte (en vasitos)';
        else if (val === 'salsa_en_plato') sauceText = 'En el plato';
        else if (val === 'sin_salsa') sauceText = 'Sin salsas';
      }

      var notes = customIngredients ? customIngredients.value.trim() : '';

      // Crear objeto del item
      var cartItem = {
        id: Date.now() + '_' + Math.random().toString(36).substr(2, 5),
        name: tempDish.name,
        priceStr: tempDish.priceStr,
        rawPriceNum: tempDish.rawPriceNum,
        qty: tempDish.qty,
        category: tempDish.category,
        sauceText: sauceText,
        ingredients: notes,
        imageSrc: tempDish.imageSrc
      };

      cart.push(cartItem);
      saveCart();
      updateCartUI();

      closeCustomDishModal();
      showToast('¡' + tempDish.name + ' añadido a tu pedido!');
    });
  }

  if (btnCloseCustomModal) btnCloseCustomModal.addEventListener('click', closeCustomDishModal);
  if (btnCancelCustomDish) btnCancelCustomDish.addEventListener('click', closeCustomDishModal);

  // ==========================================
  // MODAL DEL CARRITO Y CHECKOUT
  // ==========================================
  function openCartModal() {
    closeCustomDishModal();
    updateCartUI();

    if (cartFormError) {
      cartFormError.style.display = 'none';
      cartFormError.textContent = '';
    }
    if (cartCheckoutForm) cartCheckoutForm.style.display = 'block';
    if (cartSuccessScreen) cartSuccessScreen.style.display = 'none';

    // Sincronizar estado de radios
    syncDeliveryTypeVisibility();
    syncRadioCards('cartDeliveryType');
    syncRadioCards('cartPaymentMethod');

    if (cartModal) {
      cartModal.classList.add('is-active');
      cartModal.setAttribute('aria-hidden', 'false');
      document.body.classList.add('modal-open');
    }
  }

  function closeCartModal() {
    if (cartModal) {
      cartModal.classList.remove('is-active');
      cartModal.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('modal-open');
  }

  if (btnNavCart) btnNavCart.addEventListener('click', openCartModal);
  if (floatingCartTrigger) floatingCartTrigger.addEventListener('click', openCartModal);
  if (btnCloseCartModal) btnCloseCartModal.addEventListener('click', closeCartModal);
  if (btnContinueShopping) btnContinueShopping.addEventListener('click', closeCartModal);

  // Enlaces rápidos dentro del carrito para ir a secciones
  function bindQuickLink(el, targetId) {
    if (el) {
      el.addEventListener('click', function(e) {
        closeCartModal();
        var target = document.getElementById(targetId);
        if (target) {
          if (target.tagName.toLowerCase() === 'details') target.open = true;
          setTimeout(function() {
            target.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }, 150);
        }
      });
    }
  }
  bindQuickLink(cartAddDrinksLink, 'bebidas');
  bindQuickLink(cartAddDessertsLink, 'frutas');
  bindQuickLink(cartAddMoreLink, 'carta');

  // Acciones dentro de la lista de artículos en el carrito
  if (cartItemsList) {
    cartItemsList.addEventListener('click', function(e) {
      var btn = e.target.closest('button[data-action]');
      if (!btn) return;

      var action = btn.getAttribute('data-action');
      var index = parseInt(btn.getAttribute('data-index'), 10);
      if (isNaN(index) || !cart[index]) return;

      if (action === 'qty-plus') {
        if (cart[index].qty < 99) {
          cart[index].qty++;
          saveCart();
          updateCartUI();
        }
      } else if (action === 'qty-minus') {
        if (cart[index].qty > 1) {
          cart[index].qty--;
          saveCart();
          updateCartUI();
        } else {
          // Si está en 1 y le da menos, eliminar
          cart.splice(index, 1);
          saveCart();
          updateCartUI();
        }
      } else if (action === 'remove') {
        cart.splice(index, 1);
        saveCart();
        updateCartUI();
      }
    });
  }

  // Vaciar carrito
  if (btnClearCart) {
    btnClearCart.addEventListener('click', function() {
      if (cart.length === 0) return;
      if (confirm('¿Estás seguro de que deseas vaciar todos los artículos de tu pedido?')) {
        cart = [];
        saveCart();
        updateCartUI();
      }
    });
  }

  // ==========================================
  // SINCRONIZACIÓN DE RADIOS Y CONDICIONALES
  // ==========================================
  function syncRadioCards(name) {
    document.querySelectorAll('input[name="' + name + '"]').forEach(function(radio) {
      var card = radio.closest('.delivery-card, .payment-card, .sauce-card');
      if (card) {
        if (radio.checked) {
          card.classList.add('is-selected');
        } else {
          card.classList.remove('is-selected');
        }
      }
    });
  }

  function setLocationStatus(message, stateClass) {
    if (!cartLocationStatus) return;
    cartLocationStatus.textContent = message;
    cartLocationStatus.className = 'location-status-text' + (stateClass ? ' ' + stateClass : '');
  }

  function syncDeliveryTypeVisibility() {
    var selected = document.querySelector('input[name="cartDeliveryType"]:checked');
    var value = selected ? selected.value : 'domicilio';
    if (cartDeliveryAddressGroup) {
      cartDeliveryAddressGroup.style.display = (value === 'domicilio') ? 'block' : 'none';
    }
    if (cartDeliveryLocationGroup) {
      cartDeliveryLocationGroup.style.display = (value === 'ubicacion') ? 'block' : 'none';
    }
  }

  function requestUserLocation() {
    if (!('geolocation' in navigator)) {
      setLocationStatus('Tu navegador no soporta geolocalización. Usa "Envío a domicilio".', 'is-error');
      return;
    }

    if (btnGetCurrentLocation) {
      btnGetCurrentLocation.disabled = true;
      btnGetCurrentLocation.textContent = '⏳ Solicitando...';
    }
    setLocationStatus('Solicitando permiso para acceder a tu ubicación actual...', 'is-loading');

    navigator.geolocation.getCurrentPosition(
      function(position) {
        var lat = Number(position.coords.latitude.toFixed(6));
        var lng = Number(position.coords.longitude.toFixed(6));
        var accuracy = Math.round(position.coords.accuracy || 0);
        var mapsUrl = 'https://www.google.com/maps?q=' + lat + ',' + lng;
        var embedUrl = 'https://maps.google.com/maps?q=' + lat + ',' + lng + '&z=16&output=embed';

        currentGeoLocation = {
          lat: lat,
          lng: lng,
          accuracy: accuracy,
          mapsUrl: mapsUrl
        };

        if (cartLocationMapFrame) cartLocationMapFrame.src = embedUrl;
        if (cartLocationMapsLink) cartLocationMapsLink.href = mapsUrl;
        if (cartLocationCoords) {
          cartLocationCoords.textContent = 'Lat: ' + lat + ', Lng: ' + lng + (accuracy ? ' (±' + accuracy + 'm)' : '');
        }
        if (cartLocationPreview) cartLocationPreview.style.display = 'block';

        setLocationStatus('¡Ubicación lista! Se enviará tu enlace de Google Maps con el pedido.', 'is-success');
        if (cartFormError) {
          cartFormError.style.display = 'none';
          cartFormError.textContent = '';
        }

        if (btnGetCurrentLocation) {
          btnGetCurrentLocation.disabled = false;
          btnGetCurrentLocation.textContent = '🔄 Actualizar ubicación';
        }
      },
      function(err) {
        var errMsg = 'No se pudo obtener tu ubicación.';
        if (err && err.code === 1) {
          errMsg = 'Permiso denegado. Habilita el permiso de ubicación en tu navegador y vuelve a intentarlo.';
        } else if (err && err.code === 2) {
          errMsg = 'Ubicación no disponible en este momento. Verifica tu GPS o conexión.';
        } else if (err && err.code === 3) {
          errMsg = 'Se agotó el tiempo al buscar tu ubicación. Intenta nuevamente.';
        }
        setLocationStatus(errMsg, 'is-error');
        if (btnGetCurrentLocation) {
          btnGetCurrentLocation.disabled = false;
          btnGetCurrentLocation.textContent = '📡 Reintentar ubicación';
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0
      }
    );
  }

  if (btnGetCurrentLocation) {
    btnGetCurrentLocation.addEventListener('click', function() {
      requestUserLocation();
    });
  }

  document.addEventListener('change', function(e) {
    var name = e.target.name;
    if (name === 'customSauceOption') {
      syncRadioCards('customSauceOption');
    } else if (name === 'cartDeliveryType') {
      syncRadioCards('cartDeliveryType');
      syncDeliveryTypeVisibility();
      if (e.target.value === 'domicilio') {
        if (cartInputAddress) cartInputAddress.focus();
      } else if (e.target.value === 'ubicacion' && !currentGeoLocation) {
        requestUserLocation();
      }
    } else if (name === 'cartPaymentMethod') {
      syncRadioCards('cartPaymentMethod');
      if (e.target.value === 'efectivo') {
        if (cartPaymentEfectivoBox) cartPaymentEfectivoBox.style.display = 'block';
        if (cartPaymentTransferenciaBox) cartPaymentTransferenciaBox.style.display = 'none';
      } else {
        if (cartPaymentEfectivoBox) cartPaymentEfectivoBox.style.display = 'none';
        if (cartPaymentTransferenciaBox) cartPaymentTransferenciaBox.style.display = 'block';
      }
    }
  });

  // Cerrar modales con clic afuera
  document.addEventListener('click', function(e) {
    if (e.target === customDishModal) closeCustomDishModal();
    if (e.target === cartModal) closeCartModal();
  });

  // Cerrar modales con tecla Escape
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      if (customDishModal && customDishModal.classList.contains('is-active')) {
        closeCustomDishModal();
      } else if (cartModal && cartModal.classList.contains('is-active')) {
        closeCartModal();
      }
    }
  });

  // Delegación de clic para abrir personalización al hacer clic en "Ordenar"
  document.addEventListener('click', function(e) {
    var btn = e.target.closest('.btn-ordenar');
    if (btn) {
      e.preventDefault();
      var dishEl = btn.closest('li');
      if (dishEl) {
        openCustomDishModal(dishEl);
      }
    }
  });

  // ==========================================
  // CHECKOUT Y ENVÍO A WHATSAPP DEL PEDIDO COMPLETO
  // ==========================================
  if (cartCheckoutForm) {
    cartCheckoutForm.addEventListener('submit', function(e) {
      e.preventDefault();

      if (cart.length === 0) {
        showCartError('Tu carrito está vacío. Agrega al menos un plato o bebida antes de enviar tu pedido.');
        return;
      }

      if (typeof window.oslyIsOrderLimitReached === 'function' && window.oslyIsOrderLimitReached()) {
        var waitMsg = typeof window.oslyGetOrderWaitMessage === 'function'
          ? window.oslyGetOrderWaitMessage()
          : 'Hay muchos pedidos en este momento. Por favor espera para ser atendido.';
        showCartError(waitMsg);
        return;
      }

      var name = cartInputName ? cartInputName.value.trim() : '';
      if (!name) {
        showCartError('Por favor ingresa tu nombre para saber a quién entregarle el pedido.');
        if (cartInputName) cartInputName.focus();
        return;
      }

      var deliveryRadio = document.querySelector('input[name="cartDeliveryType"]:checked');
      var deliveryType = deliveryRadio ? deliveryRadio.value : 'domicilio';
      var address = cartInputAddress ? cartInputAddress.value.trim() : '';
      var locationRef = cartInputLocationRef ? cartInputLocationRef.value.trim() : '';

      if (deliveryType === 'domicilio' && !address) {
        showCartError('Por favor ingresa la dirección de entrega de tu domicilio.');
        if (cartInputAddress) cartInputAddress.focus();
        return;
      }

      if (deliveryType === 'ubicacion' && !currentGeoLocation) {
        showCartError('Por favor permite el acceso a tu ubicación actual para poder enviarla con tu pedido.');
        requestUserLocation();
        return;
      }

      var paymentRadio = document.querySelector('input[name="cartPaymentMethod"]:checked');
      var paymentMethod = paymentRadio ? paymentRadio.value : 'efectivo';
      var cashAmount = cartInputCashAmount ? cartInputCashAmount.value.trim() : '';
      var transferApp = cartSelectTransferApp ? cartSelectTransferApp.value : 'Por definir';

      var phone = cartInputPhone ? cartInputPhone.value.trim() : '';
      var orderNotes = cartInputOrderNotes ? cartInputOrderNotes.value.trim() : '';

      // Guardar datos en localStorage
      try {
        localStorage.setItem('osly_customer_name', name);
        if (phone) localStorage.setItem('osly_customer_phone', phone);
        if (address) localStorage.setItem('osly_customer_address', address);
      } catch (err) {}

      var totalCount = getCartCount();
      var totalSum = getCartTotal();
      var totalText = formatCartTotal(totalSum);

      // CONSTRUCCIÓN DEL MENSAJE COMPLETO DE WHATSAPP
      var lines = [];
      lines.push('🍔 *NUEVO PEDIDO COMPLETO - OSLY*');
      lines.push('────────────────────────');
      lines.push('📦 *ARTÍCULOS DEL PEDIDO:*');
      lines.push('');

      var numberEmojis = ['1️⃣', '2️⃣', '3️⃣', '4️⃣', '5️⃣', '6️⃣', '7️⃣', '8️⃣', '9️⃣', '🔟'];

      cart.forEach(function(item, idx) {
        var numBadge = (idx < numberEmojis.length) ? numberEmojis[idx] : '▪️';
        var itemLine = numBadge + ' *' + item.name + '* (x' + item.qty + ')';
        if (item.rawPriceNum > 0) {
          itemLine += ' - ' + formatPrice(item.rawPriceNum * item.qty);
          if (item.qty > 1) {
            itemLine += ' (' + item.priceStr + ' c/u)';
          }
        } else {
          itemLine += ' - El precio varía según el sabor (' + item.priceStr + ')';
        }
        lines.push(itemLine);

        var details = [];
        if (item.sauceText) details.push('🥣 ' + item.sauceText);
        if (item.ingredients) details.push('🥓 ' + item.ingredients);

        if (details.length > 0) {
          lines.push('   ' + details.join(' | '));
        }
        lines.push('');
      });

      lines.push('────────────────────────');
      lines.push('💰 *TOTAL ESTIMADO (' + totalCount + (totalCount === 1 ? ' artículo):*' : ' artículos):*') + ' ' + totalText);
      lines.push('────────────────────────');
      lines.push('👤 *Cliente:* ' + name);
      if (phone) {
        lines.push('📞 *Teléfono:* ' + phone);
      }

      if (deliveryType === 'domicilio') {
        lines.push('🛵 *Tipo de entrega:* Envío a domicilio');
        lines.push('📍 *Dirección de entrega:* ' + address);
      } else if (deliveryType === 'ubicacion') {
        lines.push('📍 *Tipo de entrega:* Envío a ubicación actual (GPS)');
        lines.push('🗺️ *Ubicación Google Maps:* ' + currentGeoLocation.mapsUrl);
        if (locationRef) {
          lines.push('🏠 *Referencia:* ' + locationRef);
        }
      } else {
        lines.push('🛍️ *Tipo de entrega:* Recoger en restaurante (Cra. 9 #4-31)');
      }

      lines.push('────────────────────────');
      if (paymentMethod === 'efectivo') {
        var cashMsg = 'Efectivo';
        if (cashAmount) {
          cashMsg += ' (Paga con: ' + cashAmount + ')';
        }
        lines.push('💳 *Método de pago:* ' + cashMsg);
      } else {
        var transMsg = 'Transferencia';
        if (transferApp && transferApp !== 'Por definir') {
          transMsg += ' (' + transferApp + ')';
        }
        lines.push('💳 *Método de pago:* ' + transMsg);
      }

      if (orderNotes) {
        lines.push('📝 *Notas adicionales:* ' + orderNotes);
      }

      lines.push('────────────────────────');
      lines.push('¡Hola Osly! Acabo de armar mi pedido en la página web. ¿Me confirman disponibilidad y tiempo estimado, por favor? ¡Muchas gracias!');

      var messageText = lines.join('\n');
      var waUrl = 'https://wa.me/' + RESTAURANT_WA + '?text=' + encodeURIComponent(messageText);

      // Mostrar pantalla de éxito y vaciar carrito
      if (cartCheckoutForm) cartCheckoutForm.style.display = 'none';
      if (cartSuccessScreen) {
        cartSuccessScreen.style.display = 'block';
        if (cartWaDirectLink) cartWaDirectLink.href = waUrl;
      }

      // Registrar pedido en el monitoreo diario
      if (typeof window.oslyIncrementDailyOrders === 'function') {
        window.oslyIncrementDailyOrders();
      }

      // Vaciar carrito
      cart = [];
      saveCart();
      updateCartUI();

      // Abrir WhatsApp en nueva pestaña
      var win = window.open(waUrl, '_blank');
      if (!win) {
        window.location.href = waUrl;
      }
    });
  }

  function showCartError(msg) {
    if (cartFormError) {
      cartFormError.textContent = '⚠️ ' + msg;
      cartFormError.style.display = 'flex';
      cartFormError.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    } else {
      alert(msg);
    }
  }

  // Toast flotante
  var toastTimer = null;
  function showToast(msg) {
    if (!cartToast) return;
    if (cartToastMsg) cartToastMsg.textContent = msg;
    cartToast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() {
      cartToast.classList.remove('is-visible');
    }, 2800);
  }

  // Inicializar estado del carrito al cargar
  loadCart();
  updateCartUI();
})();

// ==========================================
// LIGHTBOX PARA AMPLIAR IMÁGENES AL CLIC / TOQUE
// ==========================================
(function() {
  var lightboxModal = document.getElementById('imageLightboxModal');
  var lightboxImg = document.getElementById('imageLightboxImg');
  var lightboxCaption = document.getElementById('imageLightboxCaption');
  var btnCloseLightbox = document.getElementById('btnCloseImageLightbox');

  if (!lightboxModal || !lightboxImg) return;

  function openLightbox(src, alt) {
    if (!src) return;
    lightboxImg.src = src;
    lightboxImg.alt = alt || '';
    if (lightboxCaption) {
      lightboxCaption.textContent = alt || '';
      lightboxCaption.style.display = alt ? 'block' : 'none';
    }
    lightboxModal.classList.add('is-active');
    lightboxModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeLightbox() {
    lightboxModal.classList.remove('is-active');
    lightboxModal.setAttribute('aria-hidden', 'true');
    lightboxImg.src = '';
    var customOpen = document.getElementById('customDishModal');
    var cartOpen = document.getElementById('cartModal');
    if ((!customOpen || !customOpen.classList.contains('is-active')) &&
        (!cartOpen || !cartOpen.classList.contains('is-active'))) {
      document.body.classList.remove('modal-open');
    }
  }

  document.addEventListener('click', function(e) {
    var img = e.target.closest('.m-banner, .m-thumb');
    if (img) {
      e.preventDefault();
      e.stopPropagation();
      openLightbox(img.src, img.alt);
      return;
    }
    if (e.target === lightboxModal || e.target.closest('#btnCloseImageLightbox')) {
      closeLightbox();
    }
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && lightboxModal.classList.contains('is-active')) {
      closeLightbox();
    }
  });
})();

// ==========================================
// HORARIO DE ATENCIÓN (6 AM - 11 PM) Y MONITOREO POR LAPSO DE TIEMPO
// ==========================================
(function() {
  var OPEN_HOUR = 6;    // 6:00 a. m.
  var CLOSE_HOUR = 23;  // 11:00 p. m.
  var TIME_WINDOW_MINUTES = 15;
  var TIME_WINDOW_MS = TIME_WINDOW_MINUTES * 60 * 1000;
  var MAX_ORDERS_IN_WINDOW = 10;
  var ORDERS_TIMESTAMPS_KEY = 'osly_recent_order_timestamps';

  var liveClockEl = document.getElementById('liveClock');
  var closingCountdownEl = document.getElementById('closingCountdown');
  var statusBadgeEl = document.getElementById('restaurantStatusBadge');

  var ordersCountPillEl = document.getElementById('ordersCountPill');
  var ordersProgressBarEl = document.getElementById('ordersProgressBar');
  var ordersMonitorMsgEl = document.getElementById('ordersMonitorMsg');
  var saturationAlertEl = document.getElementById('saturationAlertBanner');

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function format12hClock(date) {
    var hours = date.getHours();
    var mins = pad2(date.getMinutes());
    var secs = pad2(date.getSeconds());
    var ampm = hours >= 12 ? 'p. m.' : 'a. m.';
    var h12 = hours % 12;
    if (h12 === 0) h12 = 12;
    return pad2(h12) + ':' + mins + ':' + secs + ' ' + ampm;
  }

  function formatDuration(totalSeconds) {
    var hrs = Math.floor(totalSeconds / 3600);
    var mins = Math.floor((totalSeconds % 3600) / 60);
    var secs = totalSeconds % 60;
    if (hrs > 0) {
      return hrs + ' h ' + pad2(mins) + ' min ' + pad2(secs) + ' s';
    }
    return mins + ' min ' + pad2(secs) + ' s';
  }

  function updateClockAndSchedule() {
    var now = new Date();
    if (liveClockEl) {
      liveClockEl.textContent = format12hClock(now);
    }

    var currentSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
    var openSec = OPEN_HOUR * 3600;
    var closeSec = CLOSE_HOUR * 3600;
    var isOpen = currentSec >= openSec && currentSec < closeSec;

    if (statusBadgeEl) {
      statusBadgeEl.classList.toggle('is-open', isOpen);
      statusBadgeEl.classList.toggle('is-closed', !isOpen);
      statusBadgeEl.textContent = isOpen ? '🟢 Abierto ahora' : '🔴 Cerrado';
    }

    if (closingCountdownEl) {
      if (isOpen) {
        var remaining = closeSec - currentSec;
        closingCountdownEl.textContent = 'Faltan ' + formatDuration(remaining) + ' para cerrar';
      } else {
        var untilOpen = currentSec < openSec
          ? (openSec - currentSec)
          : ((24 * 3600 - currentSec) + openSec);
        closingCountdownEl.textContent = 'Abrimos a las 6:00 a. m. (en ' + formatDuration(untilOpen) + ')';
      }
    }
  }

  function getRecentOrderTimestamps() {
    var now = Date.now();
    var list = [];
    try {
      var raw = localStorage.getItem(ORDERS_TIMESTAMPS_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          list = parsed.filter(function(ts) {
            return typeof ts === 'number' && (now - ts) < TIME_WINDOW_MS;
          });
        }
      }
    } catch (e) {
      list = [];
    }
    return list;
  }

  function saveRecentOrderTimestamps(list) {
    try {
      localStorage.setItem(ORDERS_TIMESTAMPS_KEY, JSON.stringify(list));
    } catch (e) {}
  }

  function getRemainingWaitSeconds(list) {
    if (!list || list.length < MAX_ORDERS_IN_WINDOW) return 0;
    var oldest = list[0];
    var waitMs = (oldest + TIME_WINDOW_MS) - Date.now();
    return waitMs > 0 ? Math.ceil(waitMs / 1000) : 0;
  }

  function getWaitMessage(waitSec) {
    return 'Hay muchos pedidos en este momento. Por favor espera ' +
      formatDuration(waitSec) + ' para ser atendido.';
  }

  function updateOrdersMonitorUI() {
    var recent = getRecentOrderTimestamps();
    saveRecentOrderTimestamps(recent);

    var count = recent.length;
    var pct = Math.min(100, Math.round((count / MAX_ORDERS_IN_WINDOW) * 100));
    var isFull = count >= MAX_ORDERS_IN_WINDOW;
    var waitSec = getRemainingWaitSeconds(recent);

    if (ordersCountPillEl) {
      ordersCountPillEl.textContent = count + ' / ' + MAX_ORDERS_IN_WINDOW + ' (' + TIME_WINDOW_MINUTES + ' min)';
    }
    if (ordersProgressBarEl) {
      ordersProgressBarEl.style.width = pct + '%';
      ordersProgressBarEl.classList.toggle('is-warning', count >= Math.floor(MAX_ORDERS_IN_WINDOW * 0.7) && !isFull);
      ordersProgressBarEl.classList.toggle('is-full', isFull);
    }
    if (saturationAlertEl) {
      if (isFull) {
        saturationAlertEl.innerHTML = '⏳ <strong>Hay muchos pedidos en este momento:</strong> Por favor espera <strong>' +
          formatDuration(waitSec) + '</strong> para ser atendido y evitar saturación.';
        saturationAlertEl.style.display = 'block';
      } else {
        saturationAlertEl.style.display = 'none';
      }
    }
    if (ordersMonitorMsgEl) {
      if (isFull) {
        ordersMonitorMsgEl.textContent = '⏳ Demasiados pedidos en los últimos ' + TIME_WINDOW_MINUTES + ' min. Espera ' + formatDuration(waitSec) + ' para ser atendido.';
      } else {
        var left = MAX_ORDERS_IN_WINDOW - count;
        ordersMonitorMsgEl.textContent = 'Recibiendo pedidos normalmente · ' + left + ' cupos en los últimos ' + TIME_WINDOW_MINUTES + ' min.';
      }
    }
  }

  window.oslyIsOrderLimitReached = function() {
    var recent = getRecentOrderTimestamps();
    return recent.length >= MAX_ORDERS_IN_WINDOW;
  };

  window.oslyGetOrderWaitMessage = function() {
    var recent = getRecentOrderTimestamps();
    var waitSec = getRemainingWaitSeconds(recent);
    return getWaitMessage(waitSec);
  };

  window.oslyIncrementDailyOrders = function() {
    var recent = getRecentOrderTimestamps();
    recent.push(Date.now());
    saveRecentOrderTimestamps(recent);
    updateOrdersMonitorUI();
  };

  function tickAll() {
    updateClockAndSchedule();
    updateOrdersMonitorUI();
  }

  tickAll();
  setInterval(tickAll, 1000);
})();

// ==========================================
// MODO TENDERO: DESACTIVAR ARTÍCULOS E INGREDIENTES AGOTADOS
// ==========================================
(function() {
  var VENDOR_PIN = '1234';
  var DISABLED_ITEMS_KEY = 'osly_disabled_items';
  var DISABLED_INGREDIENTS_KEY = 'osly_disabled_ingredients';
  var CUSTOM_INGREDIENTS_KEY = 'osly_custom_ingredients';
  var VENDOR_SESSION_KEY = 'osly_vendor_mode_active';

  var DEFAULT_INGREDIENTS = [
    'Tocineta', 'Queso cheddar', 'Queso costeño', 'Quesillo', 'Chorizo',
    'Butifarra', 'Salchicha ranchera', 'Pollo desmechado', 'Carne de res',
    'Maíz tierno', 'Piña', 'Champiñones', 'Papas francesas',
    'Huevos de codorniz', 'Salsa tártara', 'Salsa chipotle'
  ];

  var vendorBar = document.getElementById('vendorModeBar');
  var vendorSummaryText = document.getElementById('vendorSummaryText');
  var btnToggleVendor = document.getElementById('btnToggleVendorMode');
  var btnExitVendor = document.getElementById('btnExitVendorMode');
  var btnOpenIngModal = document.getElementById('btnOpenIngredientsModal');
  var btnEnableAll = document.getElementById('btnVendorEnableAll');

  var outOfStockNotice = document.getElementById('outOfStockIngredientsNotice');
  var modalOutOfStockNotice = document.getElementById('modalOutOfStockIngredients');

  var ingModal = document.getElementById('vendorIngredientsModal');
  var btnCloseIngModal = document.getElementById('btnCloseVendorIngredientsModal');
  var ingGrid = document.getElementById('vendorIngredientsGrid');
  var customIngInput = document.getElementById('vendorCustomIngredientInput');
  var btnAddCustomIng = document.getElementById('btnVendorAddIngredient');

  function readJsonArray(key) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function writeJsonArray(key, arr) {
    try {
      localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) {}
  }

  function getDisabledItems() {
    return readJsonArray(DISABLED_ITEMS_KEY);
  }

  function getDisabledIngredients() {
    return readJsonArray(DISABLED_INGREDIENTS_KEY);
  }

  function getAllIngredients() {
    var custom = readJsonArray(CUSTOM_INGREDIENTS_KEY);
    var combined = DEFAULT_INGREDIENTS.slice();
    custom.forEach(function(item) {
      if (combined.indexOf(item) === -1) combined.push(item);
    });
    return combined;
  }

  function setVendorModeActive(active) {
    document.body.classList.toggle('vendor-mode-active', active);
    if (vendorBar) {
      vendorBar.style.display = active ? 'block' : 'none';
    }
    try {
      if (active) sessionStorage.setItem(VENDOR_SESSION_KEY, '1');
      else sessionStorage.removeItem(VENDOR_SESSION_KEY);
    } catch (e) {}
  }

  function initMenuItemsForVendor() {
    document.querySelectorAll('section#carta details.m').forEach(function(cat) {
      var catId = cat.id || 'cat';
      cat.querySelectorAll('li').forEach(function(li) {
        var titleEl = li.querySelector('.item-head b');
        var rawName = titleEl ? titleEl.textContent.trim() : 'item';
        li.setAttribute('data-item-key', catId + '::' + rawName);

        var actions = li.querySelector('.item-actions');
        if (actions && !actions.querySelector('.btn-vendor-toggle')) {
          var toggleBtn = document.createElement('button');
          toggleBtn.type = 'button';
          toggleBtn.className = 'btn-vendor-toggle';
          actions.appendChild(toggleBtn);
        }
      });
    });
  }

  function applyVendorState() {
    var disabledItems = getDisabledItems();
    var disabledIngs = getDisabledIngredients();

    document.querySelectorAll('section#carta details.m li').forEach(function(li) {
      var key = li.getAttribute('data-item-key');
      var isSoldOut = disabledItems.indexOf(key) !== -1;
      li.classList.toggle('is-sold-out', isSoldOut);

      var head = li.querySelector('.item-head');
      if (head) {
        var existingPill = head.querySelector('.sold-out-pill');
        if (isSoldOut && !existingPill) {
          var pill = document.createElement('span');
          pill.className = 'sold-out-pill';
          pill.textContent = '🚫 Agotado';
          var titleEl = head.querySelector('b');
          if (titleEl) titleEl.appendChild(pill);
        } else if (!isSoldOut && existingPill) {
          existingPill.remove();
        }
      }

      var orderBtn = li.querySelector('.btn-ordenar');
      if (orderBtn) {
        orderBtn.disabled = isSoldOut;
        orderBtn.innerHTML = isSoldOut
          ? '<span class="btn-ordenar-icon">🚫</span> Agotado'
          : '<span class="btn-ordenar-icon">🛍️</span> Ordenar';
      }

      var toggleBtn = li.querySelector('.btn-vendor-toggle');
      if (toggleBtn) {
        toggleBtn.textContent = isSoldOut ? '✅ Activar' : '🚫 Agotar';
      }
    });

    if (outOfStockNotice) {
      if (disabledIngs.length > 0) {
        outOfStockNotice.innerHTML = '⚠️ <strong>Ingredientes agotados por el momento:</strong> ' +
          disabledIngs.map(function(s) { return s.replace(/</g, '&lt;'); }).join(', ');
        outOfStockNotice.style.display = 'block';
      } else {
        outOfStockNotice.style.display = 'none';
      }
    }

    if (modalOutOfStockNotice) {
      if (disabledIngs.length > 0) {
        modalOutOfStockNotice.innerHTML = '⚠️ <strong>Ingredientes agotados hoy:</strong> ' +
          disabledIngs.map(function(s) { return s.replace(/</g, '&lt;'); }).join(', ');
        modalOutOfStockNotice.style.display = 'block';
      } else {
        modalOutOfStockNotice.style.display = 'none';
      }
    }

    if (vendorSummaryText) {
      vendorSummaryText.textContent =
        disabledItems.length + (disabledItems.length === 1 ? ' artículo agotado' : ' artículos agotados') +
        ' · ' +
        disabledIngs.length + (disabledIngs.length === 1 ? ' ingrediente agotado' : ' ingredientes agotados');
    }
  }

  function renderIngredientsGrid() {
    if (!ingGrid) return;
    var allIngs = getAllIngredients();
    var disabledIngs = getDisabledIngredients();

    ingGrid.innerHTML = '';
    allIngs.forEach(function(ing) {
      var isOut = disabledIngs.indexOf(ing) !== -1;
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vendor-ing-chip' + (isOut ? ' is-out' : '');
      btn.setAttribute('data-ingredient', ing);
      btn.textContent = (isOut ? '🚫 ' : '✅ ') + ing;
      ingGrid.appendChild(btn);
    });
  }

  function openIngModal() {
    if (!ingModal) return;
    renderIngredientsGrid();
    ingModal.classList.add('is-active');
    ingModal.setAttribute('aria-hidden', 'false');
    document.body.classList.add('modal-open');
  }

  function closeIngModal() {
    if (!ingModal) return;
    ingModal.classList.remove('is-active');
    ingModal.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('modal-open');
  }

  if (btnToggleVendor) {
    btnToggleVendor.addEventListener('click', function() {
      if (document.body.classList.contains('vendor-mode-active')) {
        setVendorModeActive(false);
        return;
      }
      var pin = window.prompt('Ingresa el PIN de tendero para gestionar disponibilidad (PIN: 1234):');
      if (pin === null) return;
      if (pin.trim() === VENDOR_PIN) {
        setVendorModeActive(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        alert('PIN incorrecto.');
      }
    });
  }

  if (btnExitVendor) {
    btnExitVendor.addEventListener('click', function() {
      setVendorModeActive(false);
    });
  }

  if (btnOpenIngModal) {
    btnOpenIngModal.addEventListener('click', openIngModal);
  }
  if (btnCloseIngModal) {
    btnCloseIngModal.addEventListener('click', closeIngModal);
  }
  if (ingModal) {
    ingModal.addEventListener('click', function(e) {
      if (e.target === ingModal) closeIngModal();
    });
  }

  if (ingGrid) {
    ingGrid.addEventListener('click', function(e) {
      var chip = e.target.closest('.vendor-ing-chip');
      if (!chip) return;
      var ing = chip.getAttribute('data-ingredient');
      var disabledIngs = getDisabledIngredients();
      var idx = disabledIngs.indexOf(ing);
      if (idx === -1) disabledIngs.push(ing);
      else disabledIngs.splice(idx, 1);
      writeJsonArray(DISABLED_INGREDIENTS_KEY, disabledIngs);
      renderIngredientsGrid();
      applyVendorState();
    });
  }

  function addCustomIngredient() {
    if (!customIngInput) return;
    var val = customIngInput.value.trim();
    if (!val) return;
    var custom = readJsonArray(CUSTOM_INGREDIENTS_KEY);
    if (DEFAULT_INGREDIENTS.indexOf(val) === -1 && custom.indexOf(val) === -1) {
      custom.push(val);
      writeJsonArray(CUSTOM_INGREDIENTS_KEY, custom);
    }
    var disabledIngs = getDisabledIngredients();
    if (disabledIngs.indexOf(val) === -1) {
      disabledIngs.push(val);
      writeJsonArray(DISABLED_INGREDIENTS_KEY, disabledIngs);
    }
    customIngInput.value = '';
    renderIngredientsGrid();
    applyVendorState();
  }

  if (btnAddCustomIng) {
    btnAddCustomIng.addEventListener('click', addCustomIngredient);
  }
  if (customIngInput) {
    customIngInput.addEventListener('keydown', function(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        addCustomIngredient();
      }
    });
  }

  if (btnEnableAll) {
    btnEnableAll.addEventListener('click', function() {
      if (confirm('¿Reactivar todos los artículos e ingredientes agotados?')) {
        writeJsonArray(DISABLED_ITEMS_KEY, []);
        writeJsonArray(DISABLED_INGREDIENTS_KEY, []);
        applyVendorState();
        if (ingModal && ingModal.classList.contains('is-active')) {
          renderIngredientsGrid();
        }
      }
    });
  }

  document.addEventListener('click', function(e) {
    var toggleBtn = e.target.closest('.btn-vendor-toggle');
    if (!toggleBtn) return;
    var li = toggleBtn.closest('li[data-item-key]');
    if (!li) return;
    var key = li.getAttribute('data-item-key');
    var disabledItems = getDisabledItems();
    var idx = disabledItems.indexOf(key);
    if (idx === -1) disabledItems.push(key);
    else disabledItems.splice(idx, 1);
    writeJsonArray(DISABLED_ITEMS_KEY, disabledItems);
    applyVendorState();
  });

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && ingModal && ingModal.classList.contains('is-active')) {
      closeIngModal();
    }
  });

  initMenuItemsForVendor();
  applyVendorState();
  try {
    if (sessionStorage.getItem(VENDOR_SESSION_KEY) === '1') {
      setVendorModeActive(true);
    }
  } catch (e) {}
})();
