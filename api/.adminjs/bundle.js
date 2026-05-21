(function (React, adminjs, designSystem) {
  'use strict';

  function _interopDefault(e) {
    return e && e.__esModule ? e : { default: e };
  }

  var React__default = /*#__PURE__*/ _interopDefault(React);

  const api = new adminjs.ApiClient();
  const cardStyle = {
    background: '#ffffff',
    border: '1px solid #E5E7EB',
    borderRadius: '16px',
    boxShadow: '0 8px 24px rgba(15, 23, 42, 0.06)',
    padding: '20px',
  };
  const formatCurrency = (value) =>
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      maximumFractionDigits: 0,
    }).format((value || 0) / 100);
  const StatCard = ({ label, value, hint }) =>
    /*#__PURE__*/ React__default.default.createElement(
      designSystem.Box,
      {
        style: cardStyle,
        flexGrow: 1,
        minWidth: '220px',
      },
      /*#__PURE__*/ React__default.default.createElement(designSystem.Label, null, label),
      /*#__PURE__*/ React__default.default.createElement(
        designSystem.H2,
        {
          marginTop: 'default',
        },
        value,
      ),
      hint
        ? /*#__PURE__*/ React__default.default.createElement(
            designSystem.Text,
            {
              color: 'grey60',
            },
            hint,
          )
        : null,
    );
  const SimpleTable = ({ title, rows, columns }) =>
    /*#__PURE__*/ React__default.default.createElement(
      designSystem.Box,
      {
        style: cardStyle,
        width: 1,
      },
      /*#__PURE__*/ React__default.default.createElement(
        designSystem.H4,
        {
          marginBottom: 'lg',
        },
        title,
      ),
      /*#__PURE__*/ React__default.default.createElement(
        designSystem.Table,
        null,
        /*#__PURE__*/ React__default.default.createElement(
          designSystem.TableHead,
          null,
          /*#__PURE__*/ React__default.default.createElement(
            designSystem.TableRow,
            null,
            columns.map((column) =>
              /*#__PURE__*/ React__default.default.createElement(
                designSystem.TableCell,
                {
                  key: column.key,
                },
                column.label,
              ),
            ),
          ),
        ),
        /*#__PURE__*/ React__default.default.createElement(
          designSystem.TableBody,
          null,
          rows.length === 0
            ? /*#__PURE__*/ React__default.default.createElement(
                designSystem.TableRow,
                null,
                /*#__PURE__*/ React__default.default.createElement(
                  designSystem.TableCell,
                  {
                    colSpan: columns.length,
                  },
                  'No items yet.',
                ),
              )
            : rows.map((row, index) =>
                /*#__PURE__*/ React__default.default.createElement(
                  designSystem.TableRow,
                  {
                    key: row.id || index,
                  },
                  columns.map((column) =>
                    /*#__PURE__*/ React__default.default.createElement(
                      designSystem.TableCell,
                      {
                        key: column.key,
                      },
                      row[column.key] ?? '—',
                    ),
                  ),
                ),
              ),
        ),
      ),
    );
  function AdminDashboard() {
    const [state, setState] = React.useState({
      loading: true,
      data: null,
      error: null,
    });
    React.useEffect(() => {
      api
        .getDashboard()
        .then((response) => {
          setState({
            loading: false,
            data: response.data,
            error: null,
          });
        })
        .catch((error) => {
          setState({
            loading: false,
            data: null,
            error: error.message || 'Could not load dashboard',
          });
        });
    }, []);
    if (state.loading) {
      return /*#__PURE__*/ React__default.default.createElement(
        designSystem.Box,
        {
          flex: true,
          alignItems: 'center',
          justifyContent: 'center',
          height: '100%',
        },
        /*#__PURE__*/ React__default.default.createElement(designSystem.Loader, null),
      );
    }
    if (state.error) {
      return /*#__PURE__*/ React__default.default.createElement(
        designSystem.Box,
        {
          style: cardStyle,
        },
        /*#__PURE__*/ React__default.default.createElement(
          designSystem.H4,
          null,
          'Dashboard unavailable',
        ),
        /*#__PURE__*/ React__default.default.createElement(designSystem.Text, null, state.error),
      );
    }
    const {
      stats,
      recentUsers = [],
      recentWaitlistContacts = [],
      pendingKycQueue = [],
      recentPayments = [],
    } = state.data || {};
    return /*#__PURE__*/ React__default.default.createElement(
      designSystem.Box,
      {
        flex: true,
        flexDirection: 'column',
        gap: 'xl',
      },
      /*#__PURE__*/ React__default.default.createElement(
        designSystem.Box,
        null,
        /*#__PURE__*/ React__default.default.createElement(
          designSystem.H2,
          null,
          'Operations Dashboard',
        ),
        /*#__PURE__*/ React__default.default.createElement(
          designSystem.Text,
          {
            color: 'grey60',
          },
          'Generated at ',
          state.data?.generatedAt || 'unknown',
          '.',
        ),
      ),
      /*#__PURE__*/ React__default.default.createElement(
        designSystem.Box,
        {
          flex: true,
          flexWrap: 'wrap',
          gap: 'lg',
        },
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Total Users',
          value: stats?.totalUsers ?? 0,
          hint: 'Registered accounts',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Admin Users',
          value: stats?.adminUsers ?? 0,
          hint: 'Backoffice access',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Pending KYC',
          value: stats?.pendingKyc ?? 0,
          hint: 'Pending and requires review',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Trips',
          value: stats?.totalTrips ?? 0,
          hint: 'Current trip inventory',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Waitlist Leads',
          value: stats?.waitlistLeads ?? 0,
          hint: 'Captured prospects',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Gross Revenue',
          value: formatCurrency(stats?.grossRevenueArsCents),
          hint: 'Authorized and paid ARS',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Payouts On Hold',
          value: stats?.heldPayouts ?? 0,
          hint: 'Pending release',
        }),
        /*#__PURE__*/ React__default.default.createElement(StatCard, {
          label: 'Failed Emails',
          value: stats?.failedEmails ?? 0,
          hint: 'Delivery failures',
        }),
      ),
      /*#__PURE__*/ React__default.default.createElement(SimpleTable, {
        title: 'Recent Users',
        rows: recentUsers,
        columns: [
          {
            key: 'fullName',
            label: 'Name',
          },
          {
            key: 'email',
            label: 'Email',
          },
          {
            key: 'verificationStatus',
            label: 'Verification',
          },
          {
            key: 'createdAt',
            label: 'Created',
          },
        ],
      }),
      /*#__PURE__*/ React__default.default.createElement(SimpleTable, {
        title: 'Pending KYC Queue',
        rows: pendingKycQueue,
        columns: [
          {
            key: 'userId',
            label: 'User',
          },
          {
            key: 'purpose',
            label: 'Purpose',
          },
          {
            key: 'status',
            label: 'Status',
          },
          {
            key: 'createdAt',
            label: 'Created',
          },
        ],
      }),
      /*#__PURE__*/ React__default.default.createElement(SimpleTable, {
        title: 'Recent Payments',
        rows: recentPayments,
        columns: [
          {
            key: 'id',
            label: 'Payment',
          },
          {
            key: 'status',
            label: 'Status',
          },
          {
            key: 'grossAmountArs',
            label: 'Amount',
          },
          {
            key: 'escrowStatus',
            label: 'Escrow',
          },
          {
            key: 'createdAt',
            label: 'Created',
          },
        ],
      }),
      /*#__PURE__*/ React__default.default.createElement(SimpleTable, {
        title: 'Recent Waitlist Contacts',
        rows: recentWaitlistContacts,
        columns: [
          {
            key: 'name',
            label: 'Name',
          },
          {
            key: 'email',
            label: 'Email',
          },
          {
            key: 'city',
            label: 'City',
          },
          {
            key: 'status',
            label: 'Status',
          },
          {
            key: 'createdAt',
            label: 'Created',
          },
        ],
      }),
    );
  }

  AdminJS.UserComponents = {};
  AdminJS.UserComponents.AdminDashboard = AdminDashboard;
})(React, AdminJS, AdminJSDesignSystem);
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVuZGxlLmpzIiwic291cmNlcyI6WyIuLi9zcmMvbW9kdWxlcy9hZG1pbi9jb21wb25lbnRzL2Rhc2hib2FyZC5qc3giLCJlbnRyeS5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgUmVhY3QsIHsgdXNlRWZmZWN0LCB1c2VTdGF0ZSB9IGZyb20gJ3JlYWN0JztcbmltcG9ydCB7IEFwaUNsaWVudCB9IGZyb20gJ2FkbWluanMnO1xuaW1wb3J0IHtcbiAgQm94LFxuICBIMixcbiAgSDQsXG4gIExhYmVsLFxuICBMb2FkZXIsXG4gIFRhYmxlLFxuICBUYWJsZUJvZHksXG4gIFRhYmxlQ2VsbCxcbiAgVGFibGVIZWFkLFxuICBUYWJsZVJvdyxcbiAgVGV4dCxcbn0gZnJvbSAnQGFkbWluanMvZGVzaWduLXN5c3RlbSc7XG5cbmNvbnN0IGFwaSA9IG5ldyBBcGlDbGllbnQoKTtcblxuY29uc3QgY2FyZFN0eWxlID0ge1xuICBiYWNrZ3JvdW5kOiAnI2ZmZmZmZicsXG4gIGJvcmRlcjogJzFweCBzb2xpZCAjRTVFN0VCJyxcbiAgYm9yZGVyUmFkaXVzOiAnMTZweCcsXG4gIGJveFNoYWRvdzogJzAgOHB4IDI0cHggcmdiYSgxNSwgMjMsIDQyLCAwLjA2KScsXG4gIHBhZGRpbmc6ICcyMHB4Jyxcbn07XG5cbmNvbnN0IGZvcm1hdEN1cnJlbmN5ID0gKHZhbHVlKSA9PlxuICBuZXcgSW50bC5OdW1iZXJGb3JtYXQoJ2VzLUFSJywge1xuICAgIHN0eWxlOiAnY3VycmVuY3knLFxuICAgIGN1cnJlbmN5OiAnQVJTJyxcbiAgICBtYXhpbXVtRnJhY3Rpb25EaWdpdHM6IDAsXG4gIH0pLmZvcm1hdCgodmFsdWUgfHwgMCkgLyAxMDApO1xuXG5jb25zdCBTdGF0Q2FyZCA9ICh7IGxhYmVsLCB2YWx1ZSwgaGludCB9KSA9PiAoXG4gIDxCb3ggc3R5bGU9e2NhcmRTdHlsZX0gZmxleEdyb3c9ezF9IG1pbldpZHRoPVwiMjIwcHhcIj5cbiAgICA8TGFiZWw+e2xhYmVsfTwvTGFiZWw+XG4gICAgPEgyIG1hcmdpblRvcD1cImRlZmF1bHRcIj57dmFsdWV9PC9IMj5cbiAgICB7aGludCA/IDxUZXh0IGNvbG9yPVwiZ3JleTYwXCI+e2hpbnR9PC9UZXh0PiA6IG51bGx9XG4gIDwvQm94PlxuKTtcblxuY29uc3QgU2ltcGxlVGFibGUgPSAoeyB0aXRsZSwgcm93cywgY29sdW1ucyB9KSA9PiAoXG4gIDxCb3ggc3R5bGU9e2NhcmRTdHlsZX0gd2lkdGg9ezF9PlxuICAgIDxINCBtYXJnaW5Cb3R0b209XCJsZ1wiPnt0aXRsZX08L0g0PlxuICAgIDxUYWJsZT5cbiAgICAgIDxUYWJsZUhlYWQ+XG4gICAgICAgIDxUYWJsZVJvdz5cbiAgICAgICAgICB7Y29sdW1ucy5tYXAoKGNvbHVtbikgPT4gKFxuICAgICAgICAgICAgPFRhYmxlQ2VsbCBrZXk9e2NvbHVtbi5rZXl9Pntjb2x1bW4ubGFiZWx9PC9UYWJsZUNlbGw+XG4gICAgICAgICAgKSl9XG4gICAgICAgIDwvVGFibGVSb3c+XG4gICAgICA8L1RhYmxlSGVhZD5cbiAgICAgIDxUYWJsZUJvZHk+XG4gICAgICAgIHtyb3dzLmxlbmd0aCA9PT0gMCA/IChcbiAgICAgICAgICA8VGFibGVSb3c+XG4gICAgICAgICAgICA8VGFibGVDZWxsIGNvbFNwYW49e2NvbHVtbnMubGVuZ3RofT5ObyBpdGVtcyB5ZXQuPC9UYWJsZUNlbGw+XG4gICAgICAgICAgPC9UYWJsZVJvdz5cbiAgICAgICAgKSA6IChcbiAgICAgICAgICByb3dzLm1hcCgocm93LCBpbmRleCkgPT4gKFxuICAgICAgICAgICAgPFRhYmxlUm93IGtleT17cm93LmlkIHx8IGluZGV4fT5cbiAgICAgICAgICAgICAge2NvbHVtbnMubWFwKChjb2x1bW4pID0+IChcbiAgICAgICAgICAgICAgICA8VGFibGVDZWxsIGtleT17Y29sdW1uLmtleX0+e3Jvd1tjb2x1bW4ua2V5XSA/PyAn4oCUJ308L1RhYmxlQ2VsbD5cbiAgICAgICAgICAgICAgKSl9XG4gICAgICAgICAgICA8L1RhYmxlUm93PlxuICAgICAgICAgICkpXG4gICAgICAgICl9XG4gICAgICA8L1RhYmxlQm9keT5cbiAgICA8L1RhYmxlPlxuICA8L0JveD5cbik7XG5cbmV4cG9ydCBkZWZhdWx0IGZ1bmN0aW9uIEFkbWluRGFzaGJvYXJkKCkge1xuICBjb25zdCBbc3RhdGUsIHNldFN0YXRlXSA9IHVzZVN0YXRlKHsgbG9hZGluZzogdHJ1ZSwgZGF0YTogbnVsbCwgZXJyb3I6IG51bGwgfSk7XG5cbiAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICBhcGlcbiAgICAgIC5nZXREYXNoYm9hcmQoKVxuICAgICAgLnRoZW4oKHJlc3BvbnNlKSA9PiB7XG4gICAgICAgIHNldFN0YXRlKHsgbG9hZGluZzogZmFsc2UsIGRhdGE6IHJlc3BvbnNlLmRhdGEsIGVycm9yOiBudWxsIH0pO1xuICAgICAgfSlcbiAgICAgIC5jYXRjaCgoZXJyb3IpID0+IHtcbiAgICAgICAgc2V0U3RhdGUoe1xuICAgICAgICAgIGxvYWRpbmc6IGZhbHNlLFxuICAgICAgICAgIGRhdGE6IG51bGwsXG4gICAgICAgICAgZXJyb3I6IGVycm9yLm1lc3NhZ2UgfHwgJ0NvdWxkIG5vdCBsb2FkIGRhc2hib2FyZCcsXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gIH0sIFtdKTtcblxuICBpZiAoc3RhdGUubG9hZGluZykge1xuICAgIHJldHVybiAoXG4gICAgICA8Qm94IGZsZXggYWxpZ25JdGVtcz1cImNlbnRlclwiIGp1c3RpZnlDb250ZW50PVwiY2VudGVyXCIgaGVpZ2h0PVwiMTAwJVwiPlxuICAgICAgICA8TG9hZGVyIC8+XG4gICAgICA8L0JveD5cbiAgICApO1xuICB9XG5cbiAgaWYgKHN0YXRlLmVycm9yKSB7XG4gICAgcmV0dXJuIChcbiAgICAgIDxCb3ggc3R5bGU9e2NhcmRTdHlsZX0+XG4gICAgICAgIDxIND5EYXNoYm9hcmQgdW5hdmFpbGFibGU8L0g0PlxuICAgICAgICA8VGV4dD57c3RhdGUuZXJyb3J9PC9UZXh0PlxuICAgICAgPC9Cb3g+XG4gICAgKTtcbiAgfVxuXG4gIGNvbnN0IHtcbiAgICBzdGF0cyxcbiAgICByZWNlbnRVc2VycyA9IFtdLFxuICAgIHJlY2VudFdhaXRsaXN0Q29udGFjdHMgPSBbXSxcbiAgICBwZW5kaW5nS3ljUXVldWUgPSBbXSxcbiAgICByZWNlbnRQYXltZW50cyA9IFtdLFxuICB9ID0gc3RhdGUuZGF0YSB8fCB7fTtcblxuICByZXR1cm4gKFxuICAgIDxCb3ggZmxleCBmbGV4RGlyZWN0aW9uPVwiY29sdW1uXCIgZ2FwPVwieGxcIj5cbiAgICAgIDxCb3g+XG4gICAgICAgIDxIMj5PcGVyYXRpb25zIERhc2hib2FyZDwvSDI+XG4gICAgICAgIDxUZXh0IGNvbG9yPVwiZ3JleTYwXCI+R2VuZXJhdGVkIGF0IHtzdGF0ZS5kYXRhPy5nZW5lcmF0ZWRBdCB8fCAndW5rbm93bid9LjwvVGV4dD5cbiAgICAgIDwvQm94PlxuXG4gICAgICA8Qm94IGZsZXggZmxleFdyYXA9XCJ3cmFwXCIgZ2FwPVwibGdcIj5cbiAgICAgICAgPFN0YXRDYXJkIGxhYmVsPVwiVG90YWwgVXNlcnNcIiB2YWx1ZT17c3RhdHM/LnRvdGFsVXNlcnMgPz8gMH0gaGludD1cIlJlZ2lzdGVyZWQgYWNjb3VudHNcIiAvPlxuICAgICAgICA8U3RhdENhcmQgbGFiZWw9XCJBZG1pbiBVc2Vyc1wiIHZhbHVlPXtzdGF0cz8uYWRtaW5Vc2VycyA/PyAwfSBoaW50PVwiQmFja29mZmljZSBhY2Nlc3NcIiAvPlxuICAgICAgICA8U3RhdENhcmRcbiAgICAgICAgICBsYWJlbD1cIlBlbmRpbmcgS1lDXCJcbiAgICAgICAgICB2YWx1ZT17c3RhdHM/LnBlbmRpbmdLeWMgPz8gMH1cbiAgICAgICAgICBoaW50PVwiUGVuZGluZyBhbmQgcmVxdWlyZXMgcmV2aWV3XCJcbiAgICAgICAgLz5cbiAgICAgICAgPFN0YXRDYXJkIGxhYmVsPVwiVHJpcHNcIiB2YWx1ZT17c3RhdHM/LnRvdGFsVHJpcHMgPz8gMH0gaGludD1cIkN1cnJlbnQgdHJpcCBpbnZlbnRvcnlcIiAvPlxuICAgICAgICA8U3RhdENhcmRcbiAgICAgICAgICBsYWJlbD1cIldhaXRsaXN0IExlYWRzXCJcbiAgICAgICAgICB2YWx1ZT17c3RhdHM/LndhaXRsaXN0TGVhZHMgPz8gMH1cbiAgICAgICAgICBoaW50PVwiQ2FwdHVyZWQgcHJvc3BlY3RzXCJcbiAgICAgICAgLz5cbiAgICAgICAgPFN0YXRDYXJkXG4gICAgICAgICAgbGFiZWw9XCJHcm9zcyBSZXZlbnVlXCJcbiAgICAgICAgICB2YWx1ZT17Zm9ybWF0Q3VycmVuY3koc3RhdHM/Lmdyb3NzUmV2ZW51ZUFyc0NlbnRzKX1cbiAgICAgICAgICBoaW50PVwiQXV0aG9yaXplZCBhbmQgcGFpZCBBUlNcIlxuICAgICAgICAvPlxuICAgICAgICA8U3RhdENhcmQgbGFiZWw9XCJQYXlvdXRzIE9uIEhvbGRcIiB2YWx1ZT17c3RhdHM/LmhlbGRQYXlvdXRzID8/IDB9IGhpbnQ9XCJQZW5kaW5nIHJlbGVhc2VcIiAvPlxuICAgICAgICA8U3RhdENhcmQgbGFiZWw9XCJGYWlsZWQgRW1haWxzXCIgdmFsdWU9e3N0YXRzPy5mYWlsZWRFbWFpbHMgPz8gMH0gaGludD1cIkRlbGl2ZXJ5IGZhaWx1cmVzXCIgLz5cbiAgICAgIDwvQm94PlxuXG4gICAgICA8U2ltcGxlVGFibGVcbiAgICAgICAgdGl0bGU9XCJSZWNlbnQgVXNlcnNcIlxuICAgICAgICByb3dzPXtyZWNlbnRVc2Vyc31cbiAgICAgICAgY29sdW1ucz17W1xuICAgICAgICAgIHsga2V5OiAnZnVsbE5hbWUnLCBsYWJlbDogJ05hbWUnIH0sXG4gICAgICAgICAgeyBrZXk6ICdlbWFpbCcsIGxhYmVsOiAnRW1haWwnIH0sXG4gICAgICAgICAgeyBrZXk6ICd2ZXJpZmljYXRpb25TdGF0dXMnLCBsYWJlbDogJ1ZlcmlmaWNhdGlvbicgfSxcbiAgICAgICAgICB7IGtleTogJ2NyZWF0ZWRBdCcsIGxhYmVsOiAnQ3JlYXRlZCcgfSxcbiAgICAgICAgXX1cbiAgICAgIC8+XG5cbiAgICAgIDxTaW1wbGVUYWJsZVxuICAgICAgICB0aXRsZT1cIlBlbmRpbmcgS1lDIFF1ZXVlXCJcbiAgICAgICAgcm93cz17cGVuZGluZ0t5Y1F1ZXVlfVxuICAgICAgICBjb2x1bW5zPXtbXG4gICAgICAgICAgeyBrZXk6ICd1c2VySWQnLCBsYWJlbDogJ1VzZXInIH0sXG4gICAgICAgICAgeyBrZXk6ICdwdXJwb3NlJywgbGFiZWw6ICdQdXJwb3NlJyB9LFxuICAgICAgICAgIHsga2V5OiAnc3RhdHVzJywgbGFiZWw6ICdTdGF0dXMnIH0sXG4gICAgICAgICAgeyBrZXk6ICdjcmVhdGVkQXQnLCBsYWJlbDogJ0NyZWF0ZWQnIH0sXG4gICAgICAgIF19XG4gICAgICAvPlxuXG4gICAgICA8U2ltcGxlVGFibGVcbiAgICAgICAgdGl0bGU9XCJSZWNlbnQgUGF5bWVudHNcIlxuICAgICAgICByb3dzPXtyZWNlbnRQYXltZW50c31cbiAgICAgICAgY29sdW1ucz17W1xuICAgICAgICAgIHsga2V5OiAnaWQnLCBsYWJlbDogJ1BheW1lbnQnIH0sXG4gICAgICAgICAgeyBrZXk6ICdzdGF0dXMnLCBsYWJlbDogJ1N0YXR1cycgfSxcbiAgICAgICAgICB7IGtleTogJ2dyb3NzQW1vdW50QXJzJywgbGFiZWw6ICdBbW91bnQnIH0sXG4gICAgICAgICAgeyBrZXk6ICdlc2Nyb3dTdGF0dXMnLCBsYWJlbDogJ0VzY3JvdycgfSxcbiAgICAgICAgICB7IGtleTogJ2NyZWF0ZWRBdCcsIGxhYmVsOiAnQ3JlYXRlZCcgfSxcbiAgICAgICAgXX1cbiAgICAgIC8+XG5cbiAgICAgIDxTaW1wbGVUYWJsZVxuICAgICAgICB0aXRsZT1cIlJlY2VudCBXYWl0bGlzdCBDb250YWN0c1wiXG4gICAgICAgIHJvd3M9e3JlY2VudFdhaXRsaXN0Q29udGFjdHN9XG4gICAgICAgIGNvbHVtbnM9e1tcbiAgICAgICAgICB7IGtleTogJ25hbWUnLCBsYWJlbDogJ05hbWUnIH0sXG4gICAgICAgICAgeyBrZXk6ICdlbWFpbCcsIGxhYmVsOiAnRW1haWwnIH0sXG4gICAgICAgICAgeyBrZXk6ICdjaXR5JywgbGFiZWw6ICdDaXR5JyB9LFxuICAgICAgICAgIHsga2V5OiAnc3RhdHVzJywgbGFiZWw6ICdTdGF0dXMnIH0sXG4gICAgICAgICAgeyBrZXk6ICdjcmVhdGVkQXQnLCBsYWJlbDogJ0NyZWF0ZWQnIH0sXG4gICAgICAgIF19XG4gICAgICAvPlxuICAgIDwvQm94PlxuICApO1xufVxuIiwiQWRtaW5KUy5Vc2VyQ29tcG9uZW50cyA9IHt9O1xuaW1wb3J0IEFkbWluRGFzaGJvYXJkIGZyb20gJy4uL3NyYy9tb2R1bGVzL2FkbWluL2NvbXBvbmVudHMvZGFzaGJvYXJkJztcbkFkbWluSlMuVXNlckNvbXBvbmVudHMuQWRtaW5EYXNoYm9hcmQgPSBBZG1pbkRhc2hib2FyZDtcbiJdLCJuYW1lcyI6WyJhcGkiLCJBcGlDbGllbnQiLCJjYXJkU3R5bGUiLCJiYWNrZ3JvdW5kIiwiYm9yZGVyIiwiYm9yZGVyUmFkaXVzIiwiYm94U2hhZG93IiwicGFkZGluZyIsImZvcm1hdEN1cnJlbmN5IiwidmFsdWUiLCJJbnRsIiwiTnVtYmVyRm9ybWF0Iiwic3R5bGUiLCJjdXJyZW5jeSIsIm1heGltdW1GcmFjdGlvbkRpZ2l0cyIsImZvcm1hdCIsIlN0YXRDYXJkIiwibGFiZWwiLCJoaW50IiwiUmVhY3QiLCJjcmVhdGVFbGVtZW50IiwiQm94IiwiZmxleEdyb3ciLCJtaW5XaWR0aCIsIkxhYmVsIiwiSDIiLCJtYXJnaW5Ub3AiLCJUZXh0IiwiY29sb3IiLCJTaW1wbGVUYWJsZSIsInRpdGxlIiwicm93cyIsImNvbHVtbnMiLCJ3aWR0aCIsIkg0IiwibWFyZ2luQm90dG9tIiwiVGFibGUiLCJUYWJsZUhlYWQiLCJUYWJsZVJvdyIsIm1hcCIsImNvbHVtbiIsIlRhYmxlQ2VsbCIsImtleSIsIlRhYmxlQm9keSIsImxlbmd0aCIsImNvbFNwYW4iLCJyb3ciLCJpbmRleCIsImlkIiwiQWRtaW5EYXNoYm9hcmQiLCJzdGF0ZSIsInNldFN0YXRlIiwidXNlU3RhdGUiLCJsb2FkaW5nIiwiZGF0YSIsImVycm9yIiwidXNlRWZmZWN0IiwiZ2V0RGFzaGJvYXJkIiwidGhlbiIsInJlc3BvbnNlIiwiY2F0Y2giLCJtZXNzYWdlIiwiZmxleCIsImFsaWduSXRlbXMiLCJqdXN0aWZ5Q29udGVudCIsImhlaWdodCIsIkxvYWRlciIsInN0YXRzIiwicmVjZW50VXNlcnMiLCJyZWNlbnRXYWl0bGlzdENvbnRhY3RzIiwicGVuZGluZ0t5Y1F1ZXVlIiwicmVjZW50UGF5bWVudHMiLCJmbGV4RGlyZWN0aW9uIiwiZ2FwIiwiZ2VuZXJhdGVkQXQiLCJmbGV4V3JhcCIsInRvdGFsVXNlcnMiLCJhZG1pblVzZXJzIiwicGVuZGluZ0t5YyIsInRvdGFsVHJpcHMiLCJ3YWl0bGlzdExlYWRzIiwiZ3Jvc3NSZXZlbnVlQXJzQ2VudHMiLCJoZWxkUGF5b3V0cyIsImZhaWxlZEVtYWlscyIsIkFkbWluSlMiLCJVc2VyQ29tcG9uZW50cyJdLCJtYXBwaW5ncyI6Ijs7Ozs7OztFQWdCQSxNQUFNQSxHQUFHLEdBQUcsSUFBSUMsaUJBQVMsRUFBRTtFQUUzQixNQUFNQyxTQUFTLEdBQUc7RUFDaEJDLEVBQUFBLFVBQVUsRUFBRSxTQUFTO0VBQ3JCQyxFQUFBQSxNQUFNLEVBQUUsbUJBQW1CO0VBQzNCQyxFQUFBQSxZQUFZLEVBQUUsTUFBTTtFQUNwQkMsRUFBQUEsU0FBUyxFQUFFLG1DQUFtQztFQUM5Q0MsRUFBQUEsT0FBTyxFQUFFO0VBQ1gsQ0FBQztFQUVELE1BQU1DLGNBQWMsR0FBSUMsS0FBSyxJQUMzQixJQUFJQyxJQUFJLENBQUNDLFlBQVksQ0FBQyxPQUFPLEVBQUU7RUFDN0JDLEVBQUFBLEtBQUssRUFBRSxVQUFVO0VBQ2pCQyxFQUFBQSxRQUFRLEVBQUUsS0FBSztFQUNmQyxFQUFBQSxxQkFBcUIsRUFBRTtFQUN6QixDQUFDLENBQUMsQ0FBQ0MsTUFBTSxDQUFDLENBQUNOLEtBQUssSUFBSSxDQUFDLElBQUksR0FBRyxDQUFDO0VBRS9CLE1BQU1PLFFBQVEsR0FBR0EsQ0FBQztJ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
