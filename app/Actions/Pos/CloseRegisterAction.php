<?php

namespace App\Actions\Pos;

use App\Models\CashMovement;
use App\Models\PaymentMethod;
use App\Models\RegisterSession;
use App\Models\Sale;
use App\Models\SalePayment;
use Illuminate\Support\Facades\DB;

class CloseRegisterAction
{
    /**
     * Close a register session, calculating variance between expected and actual balances.
     *
     * @param  array{register_session_id: string, closed_by: int, actual_balance?: float|int|string, notes?: string|null}  $data
     */
    public static function execute(array $data): RegisterSession
    {
        return DB::transaction(function () use ($data): RegisterSession {
            $closedBy = $data['closed_by'];
            $actualBalance = $data['actual_balance'] ?? 0;
            $notes = $data['notes'] ?? null;

            $session = RegisterSession::query()->findOrFail($data['register_session_id']);

            if ($session->status !== 'open') {
                throw new \RuntimeException('This register session is not open.');
            }

            $cashPaymentMethodIds = PaymentMethod::query()
                ->where('type', 'cash')
                ->pluck('id');

            // Expected drawer balance only includes cash actually received.
            // Card / mobile-money payments never enter the cash drawer, so
            // they are excluded; change handed back reduces the drawer.
            $cashSaleIds = Sale::query()
                ->where('register_session_id', $session->getKey())
                ->whereIn(
                    'id',
                    SalePayment::query()
                        ->select('sale_id')
                        ->whereIn('payment_method_id', $cashPaymentMethodIds),
                )
                ->pluck('id');

            $cashInFromSales = (float) SalePayment::query()
                ->whereIn('sale_id', $cashSaleIds)
                ->sum('amount');

            $cashChangeGiven = (float) Sale::query()
                ->whereIn('id', $cashSaleIds)
                ->sum('change_amount');

            $cashIn = (float) CashMovement::query()
                ->where('register_session_id', $session->getKey())
                ->where('type', 'in')
                ->sum('amount');

            $cashOut = (float) CashMovement::query()
                ->where('register_session_id', $session->getKey())
                ->where('type', 'out')
                ->sum('amount');

            $expectedBalance = (float) $session->opening_balance
                + $cashInFromSales
                - $cashChangeGiven
                + $cashIn
                - $cashOut;

            $variance = (float) $actualBalance - $expectedBalance;

            $session->update([
                'closed_by' => $closedBy,
                'actual_balance' => $actualBalance,
                'expected_balance' => $expectedBalance,
                'variance' => $variance,
                'closing_balance' => $actualBalance,
                'status' => 'closed',
                'closed_at' => now(),
                'notes' => $notes,
            ]);

            return $session;
        });
    }
}
