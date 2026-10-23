'use client';

import { useEffect, useState } from 'react';

import { useDomainServices } from '@/hooks/use-domain-services';
import type { Customer } from '@/types/entities';

/**
 * The order's customer in full: the order only carries the name and phone, and the side rail
 * needs the email to tell whether the customer can be reached. Null until it loads, and
 * when it cannot (the rail then keeps quiet instead of guessing).
 */
export function useOrderCustomer(customerId: string | undefined): Customer | null {
  const { customers } = useDomainServices();
  const [customer, setCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    if (!customerId) {
      return;
    }
    let isCurrent = true;
    customers
      .getById(customerId)
      .then((found) => {
        if (isCurrent) {
          setCustomer(found);
        }
      })
      .catch(() => undefined);
    return () => {
      isCurrent = false;
    };
  }, [customers, customerId]);

  return customer;
}
