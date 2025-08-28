/**
 * Variant Quantity Handler
 * 
 * This script handles variant changes and updates the quantity selector
 * with the correct step value based on the selected variant.
 * 
 * The step value is determined by:
 * 1. If the variant has a title containing "CS " (e.g., "CS 12"), use that number
 * 2. If the variant has a metafield called "case_size", use that value
 * 3. Otherwise, default to 1
 */

(function() {
  'use strict';

  // Initialize the variant quantity handler
  function initVariantQuantityHandler() {
    console.log('Initializing variant quantity handler');
    
    // Find all variant selection elements on the page
    const variantSelections = document.querySelectorAll('variant-selection');
    console.log('Found variant selections:', variantSelections.length);
    
    variantSelections.forEach(function(variantSelection) {
      console.log('Adding event listener to variant selection:', variantSelection);
      // Listen for variant change events
      variantSelection.addEventListener('variant-change', function(event) {
        handleVariantChange(event);
      });
    });

    // Also initialize the quantity selector with the current variant
    // This handles the case where the page loads with a pre-selected variant
    setTimeout(function() {
      const currentVariant = getCurrentVariant();
      if (currentVariant) {
        console.log('Initializing with current variant:', currentVariant);
        updateQuantitySelector(currentVariant);
      } else {
        console.log('No current variant found');
      }
    }, 100);
  }

  // Get the currently selected variant
  function getCurrentVariant() {
    // Try to get the variant from the variant selection element
    const variantSelection = document.querySelector('variant-selection');
    if (variantSelection && variantSelection.variant && variantSelection.variant !== 'not-selected') {
      // Look for the selected variant in the DOM
      const selectedOption = variantSelection.querySelector('input[value="' + variantSelection.variant + '"]') || 
                            variantSelection.querySelector('option[value="' + variantSelection.variant + '"]');
      
      if (selectedOption) {
        // Create a simple variant object with the necessary data
        return {
          id: variantSelection.variant,
          title: selectedOption.textContent || selectedOption.value,
          inventory_management: selectedOption.dataset.inventoryManagement,
          inventory_policy: selectedOption.dataset.inventoryPolicy,
          inventory_quantity: parseInt(selectedOption.dataset.inventoryQuantity) || 0
        };
      }
    }
    
    return null;
  }

  // Handle variant changes
  function handleVariantChange(event) {
    console.log('Variant change event:', event.detail);
    const variant = event.detail.variant;
    
    if (variant) {
      updateQuantitySelector(variant);
    }
  }

  // Update the quantity selector with the new variant's step value
  function updateQuantitySelector(variant) {
    console.log('Updating quantity selector for variant:', variant);
    
    // Find the quantity selector on the page
    const quantitySelector = document.querySelector('.product-quantity-box');
    
    if (!quantitySelector) {
      console.warn('Quantity selector not found');
      return;
    }

    // Calculate the new step value
    let qtyStep = 1;
    
    // Check if variant title contains "CS " (case size)
    if (variant.title && variant.title.toLowerCase().includes('cs ')) {
      const csMatch = variant.title.toLowerCase().match(/cs\s+(\d+)/);
      if (csMatch && csMatch[1]) {
        qtyStep = parseInt(csMatch[1], 10);
        console.log('Found case size from title:', qtyStep);
      }
    }
    
    // Check if variant has a case_size metafield
    if (variant.metafields && variant.metafields.wholesale && variant.metafields.wholesale.case_size) {
      const metafieldCaseSize = parseInt(variant.metafields.wholesale.case_size, 10);
      if (!isNaN(metafieldCaseSize)) {
        qtyStep = metafieldCaseSize;
        console.log('Found case size from metafield:', qtyStep);
      }
    }
    
    // If we still don't have a step value, try to get it from the DOM
    if (qtyStep === 1) {
      const variantSelection = document.querySelector('variant-selection');
      if (variantSelection) {
        const selectedOption = variantSelection.querySelector('input[value="' + variant.id + '"]') || 
                              variantSelection.querySelector('option[value="' + variant.id + '"]');
        
        if (selectedOption && selectedOption.dataset.caseSize) {
          const domCaseSize = parseInt(selectedOption.dataset.caseSize, 10);
          if (!isNaN(domCaseSize)) {
            qtyStep = domCaseSize;
            console.log('Found case size from DOM:', qtyStep);
          }
        }
      }
    }
    
    console.log('Final quantity step value:', qtyStep);

    // Update the quantity input step attribute
    const quantityInput = quantitySelector.querySelector('.quantity-input');
    if (quantityInput) {
      quantityInput.setAttribute('data-step', qtyStep);
      
      // Reset the quantity value to the step value if it's currently 1
      const currentValue = parseInt(quantityInput.value, 10);
      quantityInput.value = qtyStep;
      
      // Update the quantity controls (enable/disable plus/minus buttons)
      if (window.PXUTheme && window.PXUTheme.quantityBox) {
        window.PXUTheme.quantityBox.updateQuantityControls(quantityInput);
      }
    }

    // Update the quantity minus button disabled state
    const minusButton = quantitySelector.querySelector('.quantity-minus');
    if (minusButton) {
      if (qtyStep === 1) {
        minusButton.setAttribute('disabled', 'disabled');
      } else {
        minusButton.removeAttribute('disabled');
      }
    }

    // Update the quantity plus button disabled state based on inventory
    const plusButton = quantitySelector.querySelector('.quantity-plus');
    if (plusButton && variant.inventory_management && variant.inventory_policy === 'deny') {
      const currentValue = parseInt(quantityInput.value, 10);
      if (variant.inventory_quantity <= currentValue) {
        plusButton.setAttribute('disabled', 'disabled');
      } else {
        plusButton.removeAttribute('disabled');
      }
    }
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initVariantQuantityHandler);
  } else {
    initVariantQuantityHandler();
  }

  // Also initialize when the page is loaded (for dynamic content)
  window.addEventListener('load', initVariantQuantityHandler);

  // Make the function available globally for manual calls if needed
  window.PXUTheme = window.PXUTheme || {};
  window.PXUTheme.variantQuantityHandler = {
    init: initVariantQuantityHandler,
    updateQuantitySelector: updateQuantitySelector
  };

})();
