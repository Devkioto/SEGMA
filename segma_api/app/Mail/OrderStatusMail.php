<?php

namespace App\Mail;

use App\Models\Order;
use App\Services\CheckoutService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

/**
 * One email for every step of an order: confirmed (paid), processing, shipped, delivered, cancelled.
 */
class OrderStatusMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public const STEPS = [
        'confirmed' => [
            'subject' => 'Your SEGMA order #:id is confirmed',
            'heading' => 'Thank you for your order',
            'message' => 'Your payment was received and your order is confirmed. We will let you know as soon as we start preparing it.',
        ],
        'processing' => [
            'subject' => 'Your SEGMA order #:id is being prepared',
            'heading' => 'We are preparing your order',
            'message' => 'Our team is inspecting and packing your timepiece with care.',
        ],
        'shipped' => [
            'subject' => 'Your SEGMA order #:id has shipped',
            'heading' => 'Your order is on its way',
            'message' => 'Your order has left our workshop and is on its way to you.',
        ],
        'delivered' => [
            'subject' => 'Your SEGMA order #:id was delivered',
            'heading' => 'Your order has been delivered',
            'message' => 'We hope you enjoy your new timepiece. Thank you for choosing SEGMA.',
        ],
        'cancelled' => [
            'subject' => 'Your SEGMA order #:id was cancelled',
            'heading' => 'Your order was cancelled',
            'message' => 'Your order has been cancelled. If you have any questions, simply reply to this email.',
        ],
    ];

    public function __construct(public Order $order, public string $step)
    {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: str_replace(':id', (string) $this->order->id, self::STEPS[$this->step]['subject']),
        );
    }

    public function content(): Content
    {
        $order = $this->order->loadMissing(['watches', 'user', 'payment']);
        $subtotal = (float) $order->watches->sum(fn ($w) => $w->pivot->price);

        return new Content(
            view: 'mails.order-status',
            with: [
                'order' => $order,
                'step' => $this->step,
                'copy' => self::STEPS[$this->step],
                'firstName' => $order->user?->first_name,
                'subtotal' => $subtotal,
                'vat' => round($subtotal * CheckoutService::VAT_RATE, 2),
                'total' => round($subtotal * (1 + CheckoutService::VAT_RATE), 2),
                'ordersUrl' => rtrim(config('app.frontend_url'), '/') . '/orders',
            ],
        );
    }
}
