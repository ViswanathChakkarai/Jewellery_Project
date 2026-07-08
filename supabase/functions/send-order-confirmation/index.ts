import { serve } from "https://deno.land/std@0.190.0/http/server.ts"

const RESEND_API_KEY = Deno.env.get('RESEND_API_KEY')

const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

serve(async (req) => {
    if (req.method === 'OPTIONS') {
        return new Response('ok', { headers: corsHeaders })
    }

    try {
        const { customerEmail, orderDetails } = await req.json()
        console.log(`Attempting to send email to: vina1993yakmd@gmail.com`)

        const { orderNumber, totalAmount, items, customerName } = orderDetails

        const emailHtml = `
        <div style="font-family: sans-serif; max-width: 600px; margin: auto; padding: 20px; border: 1px solid #eee;">
            <h2 style="color: #1a1a1a; text-align: center;">Order Confirmed!</h2>
            <p>Hi ${customerName || 'Customer'},</p>
            <p>Your order <strong>${orderNumber}</strong> has been placed successfully.</p>
            
            <div style="background: #f9f9f9; padding: 15px; border-radius: 8px; margin: 20px 0;">
                <p><strong>Total Amount:</strong> ₹${Number(totalAmount).toFixed(2)}</p>
            </div>

            <h3>Items ordered:</h3>
            <ul>
                ${items.map(item => `
                    <li>${item.name}  (x${item.quantity}) - ₹${Number(item.price).toFixed(2)}</li>
                `).join('')}
            </ul>

            <div style="margin-top: 30px; text-align: center;">
                <a href="${req.headers.get('origin') || 'http://localhost:5173'}/orders" 
                   style="background-color: #1a1a1a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">
                    View My Orders
                </a>
            </div>
        </div>
    `

        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${RESEND_API_KEY}`,
            },
            body: JSON.stringify({
                from: 'Jewellery Store <onboarding@resend.dev>',
                // NOTE: On Resend Free Tier, you can only send to your account email.
                // Use ["vina1993yakmd@gmail.com"] for testing if needed.
                to: 'vina1993yakmd@gmail.com',
                subject: `Order Confirmation - ${orderNumber}`,
                html: emailHtml,
            }),
        })

        const resData = await res.json()
        console.log('Resend API Response:', resData)

        if (!res.ok) {
            // If Resend returns an error (like 403), we return it clearly
            return new Response(JSON.stringify({
                error: 'Resend API Error',
                details: resData
            }), {
                headers: { ...corsHeaders, 'Content-Type': 'application/json' },
                status: res.status,
            })
        }

        return new Response(JSON.stringify(resData), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 200,
        })
    } catch (error) {
        console.error('Edge Function Crash:', error.message)
        return new Response(JSON.stringify({ error: error.message }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
            status: 500,
        })
    }
})
