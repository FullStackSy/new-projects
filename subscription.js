// Stripe configuration
const STRIPE_PUBLIC_KEY = 'pk_test_your_key'; // Replace with your Stripe public key
const STRIPE_PRICE_IDS = {
    monthly: 'price_monthly_29USD',
    yearly: 'price_yearly_290USD'
};

// Initialize subscription buttons
document.getElementById('subscribe-monthly')?.addEventListener('click', () => handleSubscription('monthly'));
document.getElementById('subscribe-yearly')?.addEventListener('click', () => handleSubscription('yearly'));
document.getElementById('close-pro-modal')?.addEventListener('click', () => {
    document.getElementById('pro-modal').classList.add('hidden');
});

// Plan selection handler
function selectPlan(plan) {
    const monthlyDiv = document.querySelector('[onclick="selectPlan(\'monthly\')"]');
    const yearlyDiv = document.querySelector('[onclick="selectPlan(\'yearly\')"]');
    
    // Reset styles
    monthlyDiv.classList.remove('border-indigo-400', 'bg-indigo-50');
    yearlyDiv.classList.remove('border-green-400', 'bg-green-100');
    
    // Apply selected styles
    if (plan === 'monthly') {
        monthlyDiv.classList.add('border-indigo-400', 'bg-indigo-50');
    } else {
        yearlyDiv.classList.add('border-green-400', 'bg-green-100');
    }
    
    // Update button states
    document.getElementById('subscribe-monthly').disabled = plan !== 'monthly';
    document.getElementById('subscribe-yearly').disabled = plan !== 'yearly';
}

// Handle subscription purchase
async function handleSubscription(plan) {
    // Check if user is logged in
    const user = auth.currentUser;
    if (!user) {
        showMessageBox('Please log in to subscribe to Pro features');
        return;
    }

    // Show processing state
    const badge = document.getElementById('processing-badge');
    const buttons = document.querySelectorAll('#subscribe-monthly, #subscribe-yearly');
    
    badge.classList.remove('hidden');
    buttons.forEach(btn => btn.disabled = true);

    try {
        // Create a new checkout session with Stripe
        const priceId = STRIPE_PRICE_IDS[plan];
        
        // Call your backend to create a Stripe checkout session
        const response = await fetch('/create-checkout-session', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                priceId: priceId,
                userId: user.uid,
                plan: plan
            })
        });

        const session = await response.json();
        
        // Redirect to Stripe Checkout
        const stripe = Stripe(STRIPE_PUBLIC_KEY);
        const { error } = await stripe.redirectToCheckout({
            sessionId: session.id
        });

        if (error) {
            throw error;
        }

    } catch (error) {
        console.error('Error handling subscription:', error);
        showMessageBox('Error processing subscription. Please try again.');
        
        // Reset UI state
        badge.classList.add('hidden');
        buttons.forEach(btn => btn.disabled = false);
    }
}

// Handle successful subscription completion
async function handleSubscriptionSuccess(sessionId) {
    const user = auth.currentUser;
    if (!user) return;

    try {
        // Verify the session with your backend
        const response = await fetch('/verify-subscription', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                sessionId: sessionId,
                userId: user.uid
            })
        });

        const result = await response.json();
        
        if (result.success) {
            const userRef = doc(db, 'users', user.uid);
            await updateDoc(userRef, {
                isPro: true,
                subscriptionPlan: result.plan,
                subscriptionStart: serverTimestamp(),
                subscriptionId: result.subscriptionId
            });

            showMessageBox('Successfully subscribed to Pro plan!');
            document.getElementById('pro-modal').classList.add('hidden');
            updateUIForSubscription(true);
        }
    } catch (error) {
        console.error('Error verifying subscription:', error);
        showMessageBox('Error verifying subscription. Please contact support.');
    }
}

// Check for successful Stripe redirect
window.addEventListener('load', () => {
    // Check URL for session_id parameter
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    if (sessionId) {
        handleSubscriptionSuccess(sessionId);
    }
});