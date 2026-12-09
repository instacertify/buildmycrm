<?php

namespace App\Support;

use App\Models\Customer;
use App\Models\Lead;
use App\Models\Quotation;
use App\Models\TestOrder;
use App\Models\User;

final class DeskAttribution
{
    /**
     * Laboratories run the tests. This is who handles the file, rolled up to the team manager, and who brought the business.
     *
     * @return list<array{id: int|null, name: string, title: string|null, tests: int, test_value: float, customers: int, accepted_value: float, won: int, people: list<array{id: int, name: string, title: string|null, tests: int, test_value: float, customers: int, accepted_value: float, won: int}>}>
     */
    public function for(User $viewer): array
    {
        if (! in_array($viewer->role, ['director', 'manager', 'operations_manager'], true)) {
            return [];
        }

        $users = User::query()->orderBy('name')->get();

        if ($viewer->role === 'operations_manager') {
            $users = $users
                ->filter(fn (User $user): bool => $user->id === $viewer->id || $user->manager_id === $viewer->id)
                ->values();
        }

        /** @var array<int, array{id: int, name: string, title: string|null, role: string, manager_id: int|null, tests: int, test_value: float, customers: int, accepted_value: float, won: int}> $stats */
        $stats = [];

        foreach ($users as $user) {
            $stats[$user->id] = [
                'id' => $user->id,
                'name' => $user->name,
                'title' => $user->title,
                'role' => $user->role,
                'manager_id' => $user->manager_id,
                'tests' => 0,
                'test_value' => 0.0,
                'customers' => 0,
                'accepted_value' => 0.0,
                'won' => 0,
            ];
        }

        $ids = array_keys($stats);

        if ($ids === []) {
            return [];
        }

        foreach (TestOrder::query()->whereIn('owner_id', $ids)->whereNotIn('status', ['closed'])->get(['owner_id', 'quoted_price']) as $order) {
            $ownerId = $order->owner_id;

            if (! is_int($ownerId) || ! isset($stats[$ownerId])) {
                continue;
            }

            $stats[$ownerId]['tests']++;
            $stats[$ownerId]['test_value'] += (float) $order->quoted_price;
        }

        foreach (Customer::query()->whereIn('owner_id', $ids)->get(['owner_id']) as $customer) {
            $ownerId = $customer->owner_id;

            if (! is_int($ownerId) || ! isset($stats[$ownerId])) {
                continue;
            }

            $stats[$ownerId]['customers']++;
        }

        foreach (Quotation::query()->where('status', 'accepted')->whereIn('owner_id', $ids)->get(['owner_id', 'total', 'currency', 'exchange_rate']) as $quotation) {
            $ownerId = $quotation->owner_id;

            if (! is_int($ownerId) || ! isset($stats[$ownerId])) {
                continue;
            }

            $stats[$ownerId]['accepted_value'] += $this->inr($quotation);
        }

        foreach (Lead::query()->where('stage', 'won')->whereIn('owner_id', $ids)->get(['owner_id']) as $lead) {
            $ownerId = $lead->owner_id;

            if (! is_int($ownerId) || ! isset($stats[$ownerId])) {
                continue;
            }

            $stats[$ownerId]['won']++;
        }

        /** @var array<int, list<array{id: int, name: string, title: string|null, tests: int, test_value: float, customers: int, accepted_value: float, won: int}>> $groups */
        $groups = [];

        foreach ($stats as $row) {
            if ($row['tests'] === 0 && $row['customers'] === 0 && $row['accepted_value'] <= 0 && $row['won'] === 0) {
                continue;
            }

            $head = $this->head($row['id'], $row['role'], $row['manager_id'], $stats);
            $groups[$head][] = [
                'id' => $row['id'],
                'name' => $row['name'],
                'title' => $row['title'],
                'tests' => $row['tests'],
                'test_value' => round($row['test_value'], 2),
                'customers' => $row['customers'],
                'accepted_value' => round($row['accepted_value'], 2),
                'won' => $row['won'],
            ];
        }

        $teams = [];

        foreach ($groups as $headId => $people) {
            usort($people, function (array $left, array $right): int {
                $byValue = $right['accepted_value'] <=> $left['accepted_value'];

                return $byValue !== 0 ? $byValue : strcasecmp($left['name'], $right['name']);
            });

            $head = $headId === 0 ? null : $users->firstWhere('id', $headId);
            $teams[] = [
                'id' => $head instanceof User ? $head->id : null,
                'name' => $head instanceof User ? $head->name : 'No team manager yet',
                'title' => $head instanceof User ? $head->title : null,
                'tests' => array_sum(array_column($people, 'tests')),
                'test_value' => round(array_sum(array_column($people, 'test_value')), 2),
                'customers' => array_sum(array_column($people, 'customers')),
                'accepted_value' => round(array_sum(array_column($people, 'accepted_value')), 2),
                'won' => array_sum(array_column($people, 'won')),
                'people' => $people,
            ];
        }

        usort($teams, fn (array $left, array $right): int => $right['accepted_value'] <=> $left['accepted_value']);

        return $teams;
    }

    /**
     * @param  array<int, array{id: int, name: string, title: string|null, role: string, manager_id: int|null, tests: int, test_value: float, customers: int, accepted_value: float, won: int}>  $stats
     */
    private function head(int $id, string $role, ?int $managerId, array $stats): int
    {
        if (in_array($role, ['director', 'manager', 'operations_manager'], true)) {
            return $id;
        }

        if (is_int($managerId) && isset($stats[$managerId])) {
            return $managerId;
        }

        return 0;
    }

    private function inr(Quotation $quotation): float
    {
        $value = (float) $quotation->total;
        $rate = (float) $quotation->exchange_rate;

        if ($quotation->currency === 'INR' || $quotation->currency === '') {
            return $value;
        }

        return $value * ($rate > 0 ? $rate : 1);
    }
}
