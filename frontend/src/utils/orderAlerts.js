export function orderKey(visitId, orderIndex) {
  return `${visitId}-${orderIndex}`;
}

export function formatItemCount(count) {
  return count === 1 ? "1 item" : `${count} items`;
}

export function collectNewOrders(activeVisits, seenKeys) {
  const nextSeen = new Set();
  const added = [];
  const isInitial = seenKeys === null;

  for (const visit of activeVisits) {
    visit.orders.forEach((order, index) => {
      const key = orderKey(visit.id, index);
      nextSeen.add(key);
      if (!isInitial && !order.served && !seenKeys.has(key)) {
        const itemCount = order.lines.reduce((sum, line) => sum + line.qty, 0);
        added.push({
          key,
          visitId: visit.id,
          table: visit.table,
          orderNum: index + 1,
          itemCount,
        });
      }
    });
  }

  return { nextSeen, added };
}

export function pruneUnreadOrders(unreadOrders, activeVisits) {
  if (!unreadOrders.length) return unreadOrders;
  const openKeys = new Set();
  for (const visit of activeVisits) {
    visit.orders.forEach((order, index) => {
      if (!order.served) openKeys.add(orderKey(visit.id, index));
    });
  }
  return unreadOrders.filter((item) => openKeys.has(item.key));
}

export function formatReceptionTitle({
  restaurantName = "Kesari",
  pending = [],
  helpRequests = [],
  unreadOrders = [],
}) {
  if (pending.length) {
    return "Approval requested: " + pending.map((v) => v.table).join(", ");
  }
  if (helpRequests.length) {
    return "Help: " + helpRequests.map((v) => "Table " + v.table).join(", ");
  }
  if (unreadOrders.length) {
    const tables = [...new Set(unreadOrders.map((o) => "Table " + o.table))];
    return "New order: " + tables.join(", ");
  }
  return `${restaurantName} · Reception`;
}
