import { formatCurrency, formatDate } from '../../api/client';

export default function AdminUsers({ users }) {
  return (
    <div>
      <div className="section-header">
        <div>
          <h2>Registered Users</h2>
          <p className="section-subtitle">Directory of all customer and administrator accounts ({users.length} total).</p>
        </div>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Orders</th>
                <th>Total Spent</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>#{u.id}</td>
                  <td><strong>{u.name}</strong></td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`status-badge ${u.role === 'admin' ? 'status-Shipped' : 'status-Confirmed'}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>{u.order_count}</td>
                  <td><strong>{formatCurrency(u.total_spent)}</strong></td>
                  <td>{formatDate(u.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
