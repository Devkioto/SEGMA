@php
    $track = ['confirmed' => 'Confirmed', 'processing' => 'Processing', 'shipped' => 'Shipped', 'delivered' => 'Delivered'];
    $reached = array_search($step, array_keys($track), true);
@endphp
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $copy['heading'] }}</title>
</head>
<body style="margin:0;padding:0;background:#f5f5f5;font-family:Helvetica,Arial,sans-serif;color:#111;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5;padding:32px 12px;">
    <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;">
            <tr>
                <td style="background:#111;padding:28px 32px;text-align:center;">
                    <span style="color:#fff;font-size:22px;letter-spacing:8px;font-weight:bold;">SEGMA</span>
                </td>
            </tr>

            <tr>
                <td style="padding:36px 32px 8px;">
                    <p style="margin:0 0 6px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#C40D2E;">Order #{{ $order->id }}</p>
                    <h1 style="margin:0 0 16px;font-size:24px;font-weight:normal;">{{ $copy['heading'] }}</h1>
                    <p style="margin:0 0 8px;font-size:15px;line-height:1.6;color:#444;">
                        @if($firstName)Hi {{ $firstName }},<br>@endif
                        {{ $copy['message'] }}
                        @if($step === 'cancelled' && $order->status === 'refunded')
                            <br><br>Your payment of ${{ number_format($total, 2) }} has been refunded to your card. It can take 5–10 business days to appear on your statement.
                        @endif
                    </p>
                </td>
            </tr>

            @if($step !== 'cancelled')
            <tr>
                <td style="padding:20px 32px 8px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                            @foreach($track as $key => $label)
                                @php $done = array_search($key, array_keys($track), true) <= $reached; @endphp
                                <td align="center" style="font-size:11px;letter-spacing:1px;text-transform:uppercase;color:{{ $done ? '#C40D2E' : '#bbb' }};padding-bottom:6px;">{{ $label }}</td>
                            @endforeach
                        </tr>
                        <tr>
                            @foreach($track as $key => $label)
                                @php $done = array_search($key, array_keys($track), true) <= $reached; @endphp
                                <td style="height:3px;background:{{ $done ? '#C40D2E' : '#e5e5e5' }};border-left:2px solid #fff;"></td>
                            @endforeach
                        </tr>
                    </table>
                </td>
            </tr>
            @endif

            <tr>
                <td style="padding:24px 32px 0;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #eee;">
                        @foreach($order->watches as $watch)
                            <tr>
                                <td width="76" style="padding:16px 0;border-bottom:1px solid #eee;">
                                    <img src="{{ $watch->main_img_url }}" alt="{{ $watch->title }}" width="64" height="64" style="display:block;width:64px;height:64px;object-fit:cover;background:#f5f5f5;">
                                </td>
                                <td style="padding:16px 12px;border-bottom:1px solid #eee;font-size:14px;">
                                    <strong style="font-weight:600;">{{ $watch->title }}</strong><br>
                                    <span style="color:#888;font-size:13px;">Qty {{ $watch->pivot->quantity }}</span>
                                </td>
                                <td align="right" style="padding:16px 0;border-bottom:1px solid #eee;font-size:14px;white-space:nowrap;">
                                    ${{ number_format($watch->pivot->price, 2) }}
                                </td>
                            </tr>
                        @endforeach
                    </table>

                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:12px;font-size:14px;color:#444;">
                        <tr><td style="padding:3px 0;">Subtotal</td><td align="right">${{ number_format($subtotal, 2) }}</td></tr>
                        <tr><td style="padding:3px 0;">VAT (20%)</td><td align="right">${{ number_format($vat, 2) }}</td></tr>
                        <tr><td style="padding:8px 0 0;font-size:16px;color:#111;font-weight:600;">Total</td><td align="right" style="padding:8px 0 0;font-size:16px;color:#111;font-weight:600;">${{ number_format($total, 2) }}</td></tr>
                    </table>
                </td>
            </tr>

            @if($order->shipping_address)
            <tr>
                <td style="padding:24px 32px 0;">
                    <p style="margin:0 0 4px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#888;">Shipping to</p>
                    <p style="margin:0;font-size:14px;line-height:1.5;">{{ $order->payment?->billing_name }}@if($order->payment?->billing_name)<br>@endif{{ $order->shipping_address }}</p>
                </td>
            </tr>
            @endif

            <tr>
                <td align="center" style="padding:32px;">
                    <a href="{{ $ordersUrl }}" style="display:inline-block;background:#C40D2E;color:#fff;text-decoration:none;padding:14px 32px;font-size:13px;letter-spacing:2px;text-transform:uppercase;">View my order</a>
                </td>
            </tr>

            <tr>
                <td style="background:#fafafa;padding:20px 32px;text-align:center;font-size:12px;color:#999;">
                    SEGMA · Luxury timepieces<br>You receive this email because you placed an order on SEGMA.
                </td>
            </tr>
        </table>
    </td></tr>
</table>
</body>
</html>
