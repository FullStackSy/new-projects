// Script usage tracking and paywall management
export function getScriptUsageCount() {
    const storedCount = localStorage.getItem('scriptGenerationCount');
    return parseInt(storedCount) || 0;
}

export function incrementScriptUsage() {
    const currentCount = getScriptUsageCount();
    localStorage.setItem('scriptGenerationCount', currentCount + 1);
    return currentCount + 1;
}

export function showPaywallModal() {
    const modal = document.getElementById('paywall-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');

    // Update the script count in the modal
    const countDisplay = document.getElementById('script-count');
    if (countDisplay) {
        countDisplay.textContent = getScriptUsageCount();
    }

    // Set up confetti effect
    const confetti = document.getElementById('paywall-confetti');
    if (confetti) {
        confetti.style.display = 'block';
        setTimeout(() => {
            confetti.style.display = 'none';
        }, 3000);
    }
}

// Track script generations and show paywall when limit is reached
export async function checkAndHandleScriptLimit() {
    const currentCount = getScriptUsageCount();
    
    if (currentCount >= 1 && !userSubscription.isPro) {
        showPaywallModal();
        return false; // Don't allow generation
    }
    
    return true; // Allow generation
}

// Reset script count for testing (remove in production)
export function resetScriptCount() {
    localStorage.setItem('scriptGenerationCount', '0');
}