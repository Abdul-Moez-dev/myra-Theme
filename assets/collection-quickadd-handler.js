/**
 * Collection Quickadd Handler
 * 
 * This script handles the quickadd functionality on collection pages and featured product sections.
 * It provides responsive buttons that:
 * - Show "Add to Bag" for products with default variant only
 * - Show "Add [Option Label]" for products with multiple variants initially
 * - Open quickview modal for products with variants
 * - Handle quantity based on case sizes
 * - Manage sold-out states
 */

(function() {
  'use strict';

  // Initialize the collection quickadd handler
  function initCollectionQuickaddHandler() {
    console.log('Initializing collection quickadd handler...');
    
    // Find all collection variant buttons
    const $variantButtons = $('.collection-variant-button');
    console.log(`Found ${$variantButtons.length} collection variant buttons`);
    
    // Find all collection add to bag buttons
    const $addToBagButtons = $('.collection-add-to-bag-button');
    console.log(`Found ${$addToBagButtons.length} collection add to bag buttons`);
    
    // Find all collection add to cart buttons
    const $addToCartButtons = $('.collection-add-to-cart-button');
    console.log(`Found ${$addToCartButtons.length} collection add to cart buttons`);
    
    // Find all variant option value buttons
    const $variantOptionValues = $('.variant-option-value');
    console.log(`Found ${$variantOptionValues.length} variant option value buttons`);
    
    // Log context information
    if ($('.product-recommendations').length) {
      console.log('Product recommendations section found');
    }
    if ($('.related-products').length) {
      console.log('Related products section found');
    }
    if ($('.slider-gallery').length) {
      console.log('Slider gallery found');
    }
    
    // Set up event listeners for quickadd functionality
    setupQuickaddEventListeners();
    
    // Set up event listeners for collection template buttons
    setupCollectionButtonEventListeners();
    
    // Initialize existing quickadd forms
    initializeExistingQuickaddForms();
  }

  // Set up event listeners for quickadd functionality
  function setupQuickaddEventListeners() {
    // Handle quickadd button clicks
    $(document).on('click', '[data-quickadd-button]', function(e) {
      e.preventDefault();
      handleQuickaddButtonClick($(this));
    });

    // Handle variant swatch selection
    $(document).on('change', '[data-quickadd-swatch]', function() {
      handleVariantSwatchChange($(this));
    });

    // Handle variant swatch clicks (for radio buttons)
    $(document).on('click', '[data-quickadd-swatch]', function() {
      if ($(this).attr('type') === 'radio') {
        handleVariantSwatchChange($(this));
      }
    });
  }

  // Set up event listeners for collection template buttons
  function setupCollectionButtonEventListeners() {
    // Handle collection variant button clicks (shows variant options)
    $(document).on('click', '.collection-variant-button', function(e) {
      e.preventDefault();
      handleCollectionVariantButtonClick($(this));
    });

    // Handle collection add to bag button clicks (direct add to cart)
    $(document).on('click', '.collection-add-to-bag-button', function(e) {
      e.preventDefault();
      handleCollectionAddToBagButtonClick($(this));
    });

    // Handle collection add to cart button clicks (adds selected variant to cart)
    $(document).on('click', '.collection-add-to-cart-button', function(e) {
      e.preventDefault();
      handleCollectionAddToCartButtonClick($(this));
    });

    // Handle variant option value clicks
    $(document).on('click', '.variant-option-value', function(e) {
      e.preventDefault();
      handleVariantOptionValueClick($(this));
    });
  }

  // Handle collection variant button clicks (shows variant options)
  function handleCollectionVariantButtonClick($button) {
    const productId = $button.data('product-id');
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    
    console.log('Showing variant options for product:', productId);
    
    // Show loading state
    $button.prop('disabled', true);
    $button.text('Loading...');
    
    // Hide the variant button
    $button.hide();
    
    // Show the variant options
    $variantOptions.show();
    
    // Initialize the first variant as selected
    initializeVariantSelection(productId);
    
    // Re-enable button for future use
    $button.prop('disabled', false);
    $button.text('Select ' + $button.data('option-name'));
  }

  // Handle variant option value clicks
  function handleVariantOptionValueClick($optionValue) {
    const productId = $optionValue.data('product-id');
    const optionName = $optionValue.data('option-name');
    const optionValue = $optionValue.data('option-value');
    
    console.log('Variant option selected:', { productId, optionName, optionValue });
    
    // Update selected state for this option group
    const $optionGroup = $optionValue.closest('.variant-option-group');
    $optionGroup.find('.variant-option-value').removeClass('selected');
    $optionValue.addClass('selected');
    
    // Update variant selection and check if we can show add to cart button
    updateVariantSelection(productId);
  }

  // Initialize variant selection for a product
  function initializeVariantSelection(productId) {
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    
    // Set first option as selected for each option group
    $variantOptions.find('.variant-option-group').each(function() {
      $(this).find('.variant-option-value').first().addClass('selected');
    });
    
    // Update variant selection
    updateVariantSelection(productId);
  }

  // Update variant selection and show/hide add to cart button
  function updateVariantSelection(productId) {
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    const $addToCartButton = $variantOptions.find('.collection-add-to-cart-button');
    
    // Check if all options have a selection
    const allOptionsSelected = $variantOptions.find('.variant-option-value.selected').length === $variantOptions.find('.variant-option-group').length;
    
    if (allOptionsSelected) {
      // Show add to cart button
      $addToCartButton.show();
      
      // Get selected variant ID and details
      const selectedVariantId = getSelectedVariantId(productId);
      if (selectedVariantId) {
        $addToCartButton.attr('data-variant-id', selectedVariantId);
        
        // Get variant details and update button text
        const variantDetails = getSelectedVariantDetails(productId);
        
        if (variantDetails) {
          const caseSize = variantDetails.caseSize || 1;
          const quantityText = caseSize > 1 ? ` (Qty: ${caseSize})` : '';
          $addToCartButton.text(`Add to Cart - ${variantDetails.title}${quantityText}`);
          
          // Show selected variant info
          showSelectedVariantInfo(productId, variantDetails);
        }
      } else {
        // Show error state if variant not found
        $addToCartButton.text('Variant Not Found');
        $addToCartButton.prop('disabled', true);
        console.error('Selected variant not found for product:', productId);
      }
    } else {
      // Hide add to cart button
      $addToCartButton.hide();
    }
  }

  // Get selected variant details
  function getSelectedVariantDetails(productId) {
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    const selectedOptions = {};
    
    // Get all selected option values
    $variantOptions.find('.variant-option-value.selected').each(function() {
      const optionName = $(this).data('option-name');
      const optionValue = $(this).data('option-value');
      selectedOptions[optionName] = optionValue;
    });
    
    // Find the selected variant option that has variant data
    let selectedVariant = null;
    $variantOptions.find('.variant-option-value.selected').each(function() {
      const $option = $(this);
      const variantId = $option.data('variant-id');
      const variantTitle = $option.data('variant-title');
      const variantPrice = $option.data('variant-price');
      const metafieldCaseSize = $option.data('case-size') || 1;
      
      if (variantId && variantTitle) {
        // Calculate the actual case size using the same logic as product page
        const caseSize = getVariantCaseSize(variantTitle, metafieldCaseSize);
        
        selectedVariant = {
          id: variantId,
          title: variantTitle,
          price: variantPrice,
          caseSize: caseSize
        };
        return false; // Break the loop
      }
    });
    
    return selectedVariant;
  }

  // Show selected variant information
  function showSelectedVariantInfo(productId, variantDetails) {
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    const $selectedVariantInfo = $variantOptions.find('.selected-variant-info');
    const $selectedVariantTitle = $selectedVariantInfo.find('.selected-variant-title');
    const $selectedVariantPrice = $selectedVariantInfo.find('.selected-variant-price');
    
    if (variantDetails && variantDetails.title) {
      $selectedVariantTitle.text(variantDetails.title);
      $selectedVariantPrice.text(variantDetails.price || '');
      
      // Add quantity information
      const caseSize = variantDetails.caseSize || 1;
      if (caseSize > 1) {
        $selectedVariantPrice.append(` <small>(Qty: ${caseSize})</small>`);
      }
      
      $selectedVariantInfo.show();
    } else {
      $selectedVariantInfo.hide();
    }
  }

  // Get the case size for a variant based on title and metafields
  function getVariantCaseSize(variantTitle, metafieldCaseSize) {
    let caseSize = 1;
    
    console.log('Extracting case size from:', { variantTitle, metafieldCaseSize });
    
    // Check if variant title contains "CS " (case size) - e.g., "LG 3OZ |$10.50 EA/CS 6"
    if (variantTitle && variantTitle.toLowerCase().includes('cs ')) {
      const csMatch = variantTitle.toLowerCase().match(/cs\s+(\d+)/);
      if (csMatch && csMatch[1]) {
        caseSize = parseInt(csMatch[1], 10);
        console.log('Found case size from title "CS " pattern:', caseSize);
      }
    }
    
    // Also check for other common patterns like "CS-6", "CS6", "Case 6", etc.
    if (caseSize === 1 && variantTitle) {
      const patterns = [
        /cs-(\d+)/i,           // CS-6
        /cs(\d+)/i,            // CS6
        /case\s+(\d+)/i,       // Case 6
        /case-(\d+)/i,         // Case-6
        /(\d+)\s*cs/i,         // 6 CS
        /(\d+)\s*case/i        // 6 Case
      ];
      
      for (const pattern of patterns) {
        const match = variantTitle.match(pattern);
        if (match && match[1]) {
          caseSize = parseInt(match[1], 10);
          console.log(`Found case size from pattern ${pattern}:`, caseSize);
          break;
        }
      }
    }
    
    // If we found a case size from title, use it; otherwise check metafield
    if (caseSize === 1 && metafieldCaseSize) {
      const metafieldCaseSizeInt = parseInt(metafieldCaseSize, 10);
      if (!isNaN(metafieldCaseSizeInt) && metafieldCaseSizeInt > 1) {
        caseSize = metafieldCaseSizeInt;
        console.log('Found case size from metafield:', caseSize);
      }
    }
    
    console.log('Final case size determined:', caseSize);
    return caseSize;
  }

  // Get the selected variant ID based on current option selections
  function getSelectedVariantId(productId) {
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    const selectedOptions = {};
    
    // Get all selected option values
    $variantOptions.find('.variant-option-value.selected').each(function() {
      const optionName = $(this).data('option-name');
      const optionValue = $(this).data('option-value');
      selectedOptions[optionName] = optionValue;
    });
    
    // Find the variant that matches all selected options
    // Use the new data attributes from the variant option buttons
    const $productContainer = findProductContainer(productId);
    
    if (!$productContainer.length) {
      console.error(`Product container not found for product ${productId}`);
      return null;
    }
    
    // Get all variants for this product
    const variants = [];
    $productContainer.find('.variant-option-value').each(function() {
      const $option = $(this);
      const variantId = $option.data('variant-id');
      const variantTitle = $option.data('variant-title');
      const variantPrice = $option.data('variant-price');
      const metafieldCaseSize = $option.data('case-size') || 1;
      
      if (variantId && variantTitle) {
        // Calculate the actual case size using the same logic as product page
        const caseSize = getVariantCaseSize(variantTitle, metafieldCaseSize);
        
        variants.push({
          id: variantId,
          title: variantTitle,
          price: variantPrice,
          caseSize: caseSize
        });
      }
    });
    
    // Find the variant that matches all selected options
    for (const variant of variants) {
      let matches = true;
      
      for (const optionName in selectedOptions) {
        const selectedOptionValue = selectedOptions[optionName];
        if (!variant.title.toLowerCase().includes(selectedOptionValue.toLowerCase())) {
          matches = false;
          break;
        }
      }
      
      if (matches) {
        return variant.id;
      }
    }
    
    return null;
  }

  // Reset variant selection and show original button
  function resetVariantSelection(productId) {
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    const $variantButton = $(`.collection-variant-button[data-product-id="${productId}"]`);
    const $addToCartButton = $variantOptions.find('.collection-add-to-cart-button');
    const $selectedVariantInfo = $variantOptions.find('.selected-variant-info');
    
    // Hide variant options
    $variantOptions.hide();
    
    // Show original variant button
    $variantButton.show();
    
    // Hide add to cart button
    $addToCartButton.hide();
    
    // Hide selected variant info
    $selectedVariantInfo.hide();
    
    // Reset selections
    $variantOptions.find('.variant-option-value').removeClass('selected');
    $variantOptions.find('.variant-option-group').each(function() {
      $(this).find('.variant-option-value').first().addClass('selected');
    });
  }

  // Handle collection add to cart button clicks (adds selected variant to cart)
  function handleCollectionAddToCartButtonClick($button) {
    const productId = $button.data('product-id');
    const variantId = $button.data('variant-id');
    
    if (!variantId) {
      console.error('No variant ID found for product:', productId);
      return;
    }
    
    console.log('Adding selected variant to cart:', { productId, variantId });
    
    // Show loading state
    const originalText = $button.text();
    $button.prop('disabled', true);
    $button.text('Adding...');
    
    // Get the case size for this variant using the same logic as product page
    const $variantOptions = $(`.collection-variant-options[data-product-id="${productId}"]`);
    const $selectedOption = $variantOptions.find('.variant-option-value.selected[data-variant-id="' + variantId + '"]');
    let caseSize = 1;
    
    if ($selectedOption.length) {
      const variantTitle = $selectedOption.data('variant-title');
      const metafieldCaseSize = $selectedOption.data('case-size') || 1;
      caseSize = getVariantCaseSize(variantTitle, metafieldCaseSize);
    }
    
    // Prepare cart data
    const cartData = {
      id: variantId,
      quantity: caseSize
    };
    
    // Add to cart using Shopify AJAX API
    $.ajax({
      type: 'POST',
      url: '/cart/add.js',
      data: cartData,
      dataType: 'json',
      success: function(response) {
        console.log('Successfully added to cart:', response);
        
        // Update cart count if available
        if (window.PXUTheme && window.PXUTheme.jsAjaxCart) {
          window.PXUTheme.jsAjaxCart.updateView();
        } else if (window.Shopify && window.Shopify.theme && window.Shopify.theme.jsAjaxCart) {
          window.Shopify.theme.jsAjaxCart.updateView();
        }
        
        // Show success feedback
        showCollectionButtonSuccess($button, originalText);
        
        // Reset variant selection after success
        setTimeout(() => {
          resetVariantSelection(productId);
          $button.prop('disabled', false);
          $button.text(originalText);
        }, 2000);
      },
      error: function(xhr, status, error) {
        console.error('Error adding to cart:', error);
        
        // Show error feedback
        showCollectionButtonError($button, originalText, xhr.responseJSON?.description || 'Error adding to cart');
        
        // Reset button after error
        setTimeout(() => {
          $button.prop('disabled', false);
          $button.text(originalText);
        }, 3000);
      }
    });
  }

  // Handle collection add to bag button clicks (direct add to cart)
  function handleCollectionAddToBagButtonClick($button) {
    const productId = $button.data('product-id');
    const variantId = $button.data('variant-id');
    
    console.log('Adding product directly to cart:', { productId, variantId });
    
    // Show loading state
    const originalText = $button.text();
    $button.prop('disabled', true);
    $button.text('Adding...');
    
    // Get the case size for this variant using the same logic as product page
    const $productContainer = findProductContainer(productId);
    const $variantButton = $productContainer.find('.collection-add-to-bag-button');
    let caseSize = 1;
    
    // Get the variant title and case size from the button data
    const variantTitle = $variantButton.data('variant-title') || '';
    const metafieldCaseSize = $variantButton.data('case-size') || 1;
    
    // If we don't have the variant title in the button data, try to get it from the product
    if (!variantTitle && productId && variantId) {
      // Try to get variant title from the product data
      if ($productContainer.length) {
        // Look for variant data in the product
        const productData = $productContainer.data('product');
        if (productData && productData.variants) {
          const variant = productData.variants.find(v => v.id === parseInt(variantId));
          if (variant) {
            caseSize = getVariantCaseSize(variant.title, metafieldCaseSize);
          }
        }
      }
    } else {
      caseSize = getVariantCaseSize(variantTitle, metafieldCaseSize);
    }
    
    // Prepare cart data
    const cartData = {
      id: variantId,
      quantity: caseSize
    };
    
    // Add to cart using Shopify AJAX API
    $.ajax({
      type: 'POST',
      url: '/cart/add.js',
      data: cartData,
      dataType: 'json',
      success: function(response) {
        console.log('Successfully added to cart:', response);
        
        // Update cart count if available
        if (window.PXUTheme && window.PXUTheme.jsAjaxCart) {
          window.PXUTheme.jsAjaxCart.updateView();
        } else if (window.Shopify && window.Shopify.theme && window.Shopify.theme.jsAjaxCart) {
          window.Shopify.theme.jsAjaxCart.updateView();
        }
        
        // Show success feedback
        showCollectionButtonSuccess($button, originalText);
        
        // Reset button after success
        setTimeout(() => {
          $button.prop('disabled', false);
          $button.text(originalText);
        }, 2000);
      },
      error: function(xhr, status, error) {
        console.error('Error adding to cart:', error);
        
        // Show error feedback
        showCollectionButtonError($button, originalText, xhr.responseJSON?.description || 'Error adding to cart');
        
        // Reset button after error
        setTimeout(() => {
          $button.prop('disabled', false);
          $button.text(originalText);
        }, 3000);
      }
    });
  }

  // Show success feedback for collection buttons
  function showCollectionButtonSuccess($button, originalText) {
    $button.removeClass('error').addClass('success');
    $button.text('Added!');
    
    // Reset button after success
    setTimeout(() => {
      $button.removeClass('success');
      $button.prop('disabled', false);
      $button.text(originalText);
    }, 2000);
  }

  // Show error feedback for collection buttons
  function showCollectionButtonError($button, originalText, errorMessage) {
    $button.removeClass('success').addClass('error');
    $button.text(errorMessage);
  }

  // Initialize existing quickadd forms on the page
  function initializeExistingQuickaddForms() {
    $('[data-quickadd]').each(function() {
      initializeQuickaddForm($(this));
    });
  }

  // Initialize a single quickadd form
  function initializeQuickaddForm($form) {
    const productId = $form.data('quickadd');
    const $button = $form.find('[data-quickadd-button]');
    const $variantTitle = $form.find('[data-quickadd-variant-title]');
    const $swatches = $form.find('[data-quickadd-swatches]');
    
    // For products with variants, initially hide swatches and show "Select [Option]" button
    if ($swatches.length && $swatches.children().length > 1) {
      $swatches.hide();
      $variantTitle.hide();
      
      // Set initial variant selection
      const firstVariant = $swatches.find('[data-quickadd-swatch]').first();
      if (firstVariant.length) {
        const variantId = firstVariant.val();
        const variantPrice = firstVariant.data('price');
        const variantTitle = firstVariant.data('title');
        
        // Update form with first variant
        updateQuickaddForm($form, variantId, variantPrice, variantTitle);
      }
      
      // Show "Select [Option]" button initially
      $button.addClass('selecting-variant');
      const firstOption = firstVariant.data('title');
      const firstPrice = firstVariant.data('price');
      $button.attr('data-label', `Select ${firstOption} ${firstPrice}`);
      $button.find('span').text(`Select ${firstOption} ${firstPrice}`);
    } else {
      // Product has no variants - show "Add to Bag" with product price
      const productPrice = $form.data('initial-price');
      $button.removeClass('selecting-variant');
      $button.attr('data-label', `Add to Bag ${productPrice}`);
      $button.find('span').text(`Add to Bag ${productPrice}`);
    }

    // Update button state based on current selection
    updateQuickaddButton($form);
  }

  // Handle quickadd button clicks
  function handleQuickaddButtonClick($button) {
    const $form = $button.closest('[data-quickadd]');
    const productId = $form.data('quickadd');
    
    // Check if this is a variant selection or add to cart action
    if ($button.hasClass('selecting-variant')) {
      // Show variant selection
      showVariantSelection($form);
    } else {
      // Add to cart
      addToCart($form);
    }
  }

  // Show variant selection interface
  function showVariantSelection($form) {
    const $swatches = $form.find('[data-quickadd-swatches]');
    const $variantTitle = $form.find('[data-quickadd-variant-title]');
    
    if ($swatches.length) {
      $swatches.addClass('show').show();
      $variantTitle.show();
      
      // Update button to show "Add to Bag" once variants are visible
      const $button = $form.find('[data-quickadd-button]');
      const selectedVariantId = $form.find('input[name="id"]:checked').val() || $form.find('input[name="id"]').val();
      const selectedVariant = $form.find(`input[value="${selectedVariantId}"]`);
      
      if (selectedVariant.length && selectedVariant.data('price')) {
        const variantPrice = selectedVariant.data('price');
        $button.removeClass('selecting-variant');
        $button.attr('data-label', `Add to Bag ${variantPrice}`);
        $button.find('span').text(`Add to Bag ${variantPrice}`);
      }
    }
  }

  // Handle variant swatch changes
  function handleVariantSwatchChange($swatch) {
    const $form = $swatch.closest('[data-quickadd]');
    const variantId = $swatch.val();
    const variantPrice = $swatch.data('price');
    const variantTitle = $swatch.data('title');
    const variantImage = $swatch.data('image');
    
    // Update form with selected variant
    updateQuickaddForm($form, variantId, variantPrice, variantTitle, variantImage);
    
    // Update button state
    updateQuickaddButton($form);
  }

  // Update quickadd form with selected variant
  function updateQuickaddForm($form, variantId, variantPrice, variantTitle, variantImage) {
    // Update hidden inputs
    $form.find('input[name="id"]').val(variantId);
    $form.find('input[data-quickadd-swatch]').prop('checked', false);
    $form.find(`input[value="${variantId}"]`).prop('checked', true);
    
    // Update variant title display
    const $variantTitle = $form.find('[data-quickadd-variant-title]');
    if ($variantTitle.length) {
      $variantTitle.text(variantTitle);
    }
    
    // Update quantity based on variant case size
    updateQuickaddQuantity($form, variantTitle);
    
    // Update form data attributes
    $form.attr('data-selected-variant', variantId);
    $form.attr('data-selected-price', variantPrice);
  }

  // Update quantity based on variant case size
  function updateQuickaddQuantity($form, variantTitle) {
    let qtyStep = 1;
    
    // Check if variant title contains "CS " (case size)
    if (variantTitle && variantTitle.toLowerCase().includes('cs ')) {
      const csMatch = variantTitle.toLowerCase().match(/cs\s+(\d+)/);
      if (csMatch && csMatch[1]) {
        qtyStep = parseInt(csMatch[1], 10);
        console.log('Found case size from title:', qtyStep);
      }
    }
    
    // If we still don't have a step value, try to get it from the selected swatch's data attribute
    if (qtyStep === 1) {
      const selectedVariantId = $form.find('input[name="id"]:checked').val() || $form.find('input[name="id"]').val();
      const selectedSwatch = $form.find(`input[value="${selectedVariantId}"]`);
      
      if (selectedSwatch.length && selectedSwatch.data('case-size')) {
        const caseSize = parseInt(selectedSwatch.data('case-size'), 10);
        if (!isNaN(caseSize) && caseSize > 1) {
          qtyStep = caseSize;
          console.log('Found case size from data attribute:', qtyStep);
        }
      }
    }
    
    // Update quantity input
    const $quantityInput = $form.find('input[name="quantity"]');
    if ($quantityInput.length) {
      $quantityInput.val(qtyStep);
    }
  }

  // Update quickadd button state
  function updateQuickaddButton($form) {
    const $button = $form.find('[data-quickadd-button]');
    const $swatches = $form.find('[data-quickadd-swatches]');
    const $variantTitle = $form.find('[data-quickadd-variant-title]');
    const productId = $form.data('quickadd');
    
    // Check if product has variants
    if ($swatches.length && $swatches.children().length > 1) {
      // Product has variants - check if variants are visible
      if ($swatches.is(':visible')) {
        // Variants are visible - show "Add to Bag" with selected variant price
        const selectedVariantId = $form.find('input[name="id"]:checked').val() || $form.find('input[name="id"]').val();
        const selectedVariant = $form.find(`input[value="${selectedVariantId}"]`);
        
        if (selectedVariant.length && selectedVariant.data('price')) {
          const variantPrice = selectedVariant.data('price');
          const variantTitle = selectedVariant.data('title');
          
          $button.removeClass('selecting-variant');
          $button.attr('data-label', `Add to Bag ${variantPrice}`);
          $button.find('span').text(`Add to Bag ${variantPrice}`);
          
          // Update form data
          $form.attr('data-selected-variant', selectedVariantId);
          $form.attr('data-selected-price', variantPrice);
        }
      } else {
        // Variants are hidden - show "Select [Option]" button
        const firstOption = $form.find('[data-quickadd-swatch]').first().data('title');
        const firstPrice = $form.find('[data-quickadd-swatch]').first().data('price');
        
        $button.addClass('selecting-variant');
        $button.attr('data-label', `Select ${firstOption} ${firstPrice}`);
        $button.find('span').text(`Select ${firstOption} ${firstPrice}`);
      }
    } else {
      // Product has no variants - show "Add to Bag" with product price
      const productPrice = $form.data('initial-price');
      
      $button.removeClass('selecting-variant');
      $button.attr('data-label', `Add to Bag ${productPrice}`);
      $button.find('span').text(`Add to Bag ${productPrice}`);
    }
  }

  // Add selected product to cart
  function addToCart($form) {
    const productId = $form.data('quickadd');
    const variantId = $form.find('input[name="id"]:checked').val() || $form.find('input[name="id"]').val();
    const quantity = parseInt($form.find('input[name="quantity"]').val()) || 1;
    
    if (!variantId) {
      console.warn('No variant selected for product:', productId);
      return;
    }
    
    console.log('Adding to cart:', { productId, variantId, quantity });
    
    // Show loading state
    const $button = $form.find('[data-quickadd-button]');
    const originalText = $button.find('span').text();
    $button.prop('disabled', true);
    $button.find('span').text('Adding...');
    
    // Prepare cart data
    const cartData = {
      id: variantId,
      quantity: quantity
    };
    
    // Add to cart using Shopify AJAX API
    $.ajax({
      type: 'POST',
      url: '/cart/add.js',
      data: cartData,
      dataType: 'json',
      success: function(response) {
        console.log('Successfully added to cart:', response);
        
        // Update cart count if available
        if (window.PXUTheme && window.PXUTheme.jsAjaxCart) {
          window.PXUTheme.jsAjaxCart.updateView();
        } else if (window.Shopify && window.Shopify.theme && window.Shopify.theme.jsAjaxCart) {
          window.Shopify.theme.jsAjaxCart.updateView();
        }
        
        // Show success feedback
        showQuickaddSuccess($button, originalText);
        
        // Reset form to initial state
        setTimeout(() => {
          resetQuickaddForm($form);
        }, 2000);
      },
      error: function(xhr, status, error) {
        console.error('Error adding to cart:', error);
        
        // Show error feedback
        showQuickaddError($button, originalText, xhr.responseJSON?.description || 'Error adding to cart');
        
        // Reset button after error
        setTimeout(() => {
          $button.prop('disabled', false);
          $button.find('span').text(originalText);
        }, 3000);
      }
    });
  }

  // Show success feedback
  function showQuickaddSuccess($button, originalText) {
    $button.removeClass('error').addClass('success');
    $button.find('span').text('Added!');
    
    // Reset button after success
    setTimeout(() => {
      $button.removeClass('success');
      $button.prop('disabled', false);
      $button.find('span').text(originalText);
    }, 2000);
  }

  // Show error feedback
  function showQuickaddError($button, originalText, errorMessage) {
    $button.removeClass('success').addClass('error');
    $button.find('span').text(errorMessage);
  }

  // Show success feedback for collection buttons
  function showCollectionButtonSuccess($button, originalText) {
    $button.removeClass('error').addClass('success');
    $button.text('Added!');
    
    // Reset button after success
    setTimeout(() => {
      $button.removeClass('success');
      $button.prop('disabled', false);
      $button.text(originalText);
    }, 2000);
  }

  // Show error feedback for collection buttons
  function showCollectionButtonError($button, originalText, errorMessage) {
    $button.removeClass('success').addClass('error');
    $button.text(errorMessage);
  }

  // Reset quickadd form to initial state
  function resetQuickaddForm($form) {
    // Reset variant selection
    $form.find('input[name="id"]').prop('checked', false);
    $form.find('input[name="id"]').first().prop('checked', true);
    
    // Reset quantity to default
    const $quantityInput = $form.find('input[name="quantity"]');
    if ($quantityInput.length) {
      $quantityInput.val(1);
    }
    
    // Hide variant selection
    const $swatches = $form.find('[data-quickadd-swatches]');
    const $variantTitle = $form.find('[data-quickadd-variant-title]');
    if ($swatches.length) {
      $swatches.removeClass('show').hide();
      $variantTitle.hide();
    }
    
    // Update button state
    updateQuickaddButton($form);
  }



  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initCollectionQuickaddHandler);
  } else {
    initCollectionQuickaddHandler();
  }

  // Also initialize when the page is loaded (for dynamic content)
  window.addEventListener('load', initCollectionQuickaddHandler);

  // Initialize when slider content changes (for featured collection slider)
  $(document).on('slider:ready slider:change', function() {
    console.log('Slider event detected, reinitializing collection quickadd handler');
    setTimeout(initCollectionQuickaddHandler, 100);
  });

  // Initialize when product recommendations are loaded
  $(document).on('recommendations:loaded', function() {
    console.log('Product recommendations loaded, initializing collection quickadd handler');
    setTimeout(initCollectionQuickaddHandler, 100);
  });

  // Also listen for AJAX completion in recommendations
  $(document).ajaxComplete(function(event, xhr, settings) {
    if (settings.url && settings.url.includes('recommendations')) {
      console.log('Product recommendations AJAX completed, initializing collection quickadd handler');
      setTimeout(initCollectionQuickaddHandler, 100);
    }
  });

  // Check if product has meaningful variants (not just different prices)
  function hasMeaningfulVariants(productId) {
    const $productContainer = findProductContainer(productId);
    const $variantSwatches = $productContainer.find('[data-quickadd-swatch]');
    
    if ($variantSwatches.length <= 1) {
      return false;
    }
    
    // Check if variants have different titles (not just different prices)
    const variantTitles = [];
    $variantSwatches.each(function() {
      const title = $(this).data('title');
      if (title && !variantTitles.includes(title)) {
        variantTitles.push(title);
      }
    });
    
    return variantTitles.length > 1;
  }

  // Enhanced product finding for both grid and slider views
  function findProductContainer(productId) {
    // Try multiple selectors to find the product container
    let $productContainer = $(`.product-${productId}`);
    
    if (!$productContainer.length) {
      // Try finding in slider view
      $productContainer = $(`.gallery-cell[data-product-id="${productId}"]`);
    }
    
    if (!$productContainer.length) {
      // Try finding by variant button
      $productContainer = $(`.collection-variant-button[data-product-id="${productId}"]`).closest('.gallery-cell, .product-wrap, .thumbnail');
    }
    
    if (!$productContainer.length) {
      // Try finding in any container with the product ID
      $productContainer = $(`[data-product-id="${productId}"]`).closest('.gallery-cell, .product-wrap, .thumbnail, .collection-button-container').parent();
    }
    
    if (!$productContainer.length) {
      // Try finding in product recommendations context
      $productContainer = $(`.product-recommendations .collection-variant-button[data-product-id="${productId}"]`).closest('.gallery-cell, .product-wrap, .thumbnail');
    }
    
    if (!$productContainer.length) {
      // Try finding in related products context
      $productContainer = $(`.related-products .collection-variant-button[data-product-id="${productId}"]`).closest('.gallery-cell, .product-wrap, .thumbnail');
    }
    
    console.log(`Finding product container for ${productId}:`, $productContainer.length ? 'Found' : 'Not found');
    return $productContainer;
  }

  // Make the function available globally for manual calls if needed
  window.PXUTheme = window.PXUTheme || {};
  window.PXUTheme.collectionQuickaddHandler = {
    init: initCollectionQuickaddHandler,
    updateQuickaddButton: updateQuickaddButton,
    addToCart: addToCart,
    hasMeaningfulVariants: hasMeaningfulVariants,
    findProductContainer: findProductContainer
  };

})();
