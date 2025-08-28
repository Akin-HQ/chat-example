// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck

import * as React from 'react';
import {useEffect, useState} from 'react';
import {useAuth, useUser} from "@clerk/clerk-react";
import {LoadingSpinner} from "@/components/loading-spinner.tsx";
import ApiClient from 'akin-sdk';

declare global {
    // eslint-disable-next-line @typescript-eslint/no-namespace
    namespace JSX {
        interface IntrinsicElements {
            'stripe-pricing-table': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
        }
    }
}

function Billing() {
    const {
        userId,
        getToken
    } = useAuth();

    const {user} = useUser()

    const [isLoading, setIsLoading] = useState(true);
    const [isRedirecting, setIsRedirecting] = useState(false);
    const [clientSecret, setClientSecret] = useState("");

    useEffect(() => {
        const checkSubscription = async () => {
            try {
                const token = await getToken();
                const client = new ApiClient({
                    apiKey: import.meta.env.VITE_AKIN_API_READ_ONLY_KEY,
                    bearerToken: token
                });

                const subscriptionStatus = await client.billing.isSubscribed();

                if (subscriptionStatus) {
                    setIsRedirecting(true);
                    window.location.href = await client.billing.createPortalSession(window.location.href);
                }

                const ck = await client.billing.createCustomerSession();

                setClientSecret(ck)
            } catch (error) {
                console.error('Error checking subscription:', error);
            } finally {
                setIsLoading(false);
            }
        };

        if (userId) {
            checkSubscription();
        }
    }, [userId, getToken]);

    if (isLoading || isRedirecting) {
        return (
            <div className="flex items-center justify-center py-8">
                <LoadingSpinner/>
                {isRedirecting && <p className="ml-2">Redirecting to customer portal...</p>}
            </div>
        );
    }

    return (
        <div className={"mt-[10%]"}>
            <stripe-pricing-table
                style={{width: "100%", height: "100%"}}
                pricing-table-id={import.meta.env.VITE_STRIPE_PRICING_TABLE_ID}
                publishable-key={import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY}
                client-reference-id={userId}
                customer-session-client-secret={clientSecret}
            >
            </stripe-pricing-table>
        </div>
    )
        ;
}

export default Billing;