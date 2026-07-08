/**
 * Email Service using Supabase Edge Functions
 * This resolves the CORS issue and keeps the API Key secure.
 */
import { supabase } from './supabase';

export const sendOrderConfirmation = async (customerEmail, orderDetails) => {
    try {
        console.log('Invoking send-order-confirmation edge function...');

        const { data, error } = await supabase.functions.invoke('send-order-confirmation', {
            body: {
                customerEmail,
                orderDetails: {
                    orderNumber: orderDetails.orderNumber,
                    totalAmount: orderDetails.totalAmount,
                    items: orderDetails.items.map(item => ({
                        name: item.name,
                        quantity: item.quantity,
                        price: item.price
                    })),
                    customerName: orderDetails.customerName
                }
            }
        });

        if (error) {
            console.error('Edge Function error:', error);
            return { success: false, error };
        }

        console.log('Order confirmation email response:', data);
        return { success: true, data };
    } catch (error) {
        console.error('Error calling email service:', error);
        return { success: false, error: error.message };
    }
};
