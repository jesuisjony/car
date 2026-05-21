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
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJmaWxlIjoiYnVuZGxlLmpzIiwic291cmNlcyI6WyIuLi9zcmMvbW9kdWxlcy9hZG1pbi9jb21wb25lbnRzL2Rhc2hib2FyZC5qc3giLCJlbnRyeS5qcyJdLCJzb3VyY2VzQ29udGVudCI6WyJpbXBvcnQgUmVhY3QsIHsgdXNlRWZmZWN0LCB1c2VTdGF0ZSB9IGZyb20gJ3JlYWN0JztcbmltcG9ydCB7IEFwaUNsaWVudCB9IGZyb20gJ2FkbWluanMnO1xuaW1wb3J0IHtcbiAgQm94LFxuICBIMixcbiAgSDQsXG4gIExhYmVsLFxuICBMb2FkZXIsXG4gIFRhYmxlLFxuICBUYWJsZUJvZHksXG4gIFRhYmxlQ2VsbCxcbiAgVGFibGVIZWFkLFxuICBUYWJsZVJvdyxcbiAgVGV4dCxcbn0gZnJvbSAnQGFkbWluanMvZGVzaWduLXN5c3RlbSc7XG5cbmNvbnN0IGFwaSA9IG5ldyBBcGlDbGllbnQoKTtcblxuY29uc3QgY2FyZFN0eWxlID0ge1xuICBiYWNrZ3JvdW5kOiAnI2ZmZmZmZicsXG4gIGJvcmRlcjogJzFweCBzb2xpZCAjRTVFN0VCJyxcbiAgYm9yZGVyUmFkaXVzOiAnMTZweCcsXG4gIGJveFNoYWRvdzogJzAgOHB4IDI0cHggcmdiYSgxNSwgMjMsIDQyLCAwLjA2KScsXG4gIHBhZGRpbmc6ICcyMHB4Jyxcbn07XG5cbmNvbnN0IGZvcm1hdEN1cnJlbmN5ID0gKHZhbHVlKSA9PlxuICBuZXcgSW50bC5OdW1iZXJGb3JtYXQoJ2VzLUFSJywge1xuICAgIHN0eWxlOiAnY3VycmVuY3knLFxuICAgIGN1cnJlbmN5OiAnQVJTJyxcbiAgICBtYXhpbXVtRnJhY3Rpb25EaWdpdHM6IDAsXG4gIH0pLmZvcm1hdCgodmFsdWUgfHwgMCkgLyAxMDApO1xuXG5jb25zdCBTdGF0Q2FyZCA9ICh7IGxhYmVsLCB2YWx1ZSwgaGludCB9KSA9PiAoXG4gIDxCb3ggc3R5bGU9e2NhcmRTdHlsZX0gZmxleEdyb3c9ezF9IG1pbldpZHRoPVwiMjIwcHhcIj5cbiAgICA8TGFiZWw+e2xhYmVsfTwvTGFiZWw+XG4gICAgPEgyIG1hcmdpblRvcD1cImRlZmF1bHRcIj57dmFsdWV9PC9IMj5cbiAgICB7aGludCA/IDxUZXh0IGNvbG9yPVwiZ3JleTYwXCI+e2hpbnR9PC9UZXh0PiA6IG51bGx9XG4gIDwvQm94PlxuKTtcblxuY29uc3QgU2ltcGxlVGFibGUgPSAoeyB0aXRsZSwgcm93cywgY29sdW1ucyB9KSA9PiAoXG4gIDxCb3ggc3R5bGU9e2NhcmRTdHlsZX0gd2lkdGg9ezF9PlxuICAgIDxINCBtYXJnaW5Cb3R0b209XCJsZ1wiPnt0aXRsZX08L0g0PlxuICAgIDxUYWJsZT5cbiAgICAgIDxUYWJsZUhlYWQ+XG4gICAgICAgIDxUYWJsZVJvdz5cbiAgICAgICAgICB7Y29sdW1ucy5tYXAoKGNvbHVtbikgPT4gKFxuICAgICAgICAgICAgPFRhYmxlQ2VsbCBrZXk9e2NvbHVtbi5rZXl9Pntjb2x1bW4ubGFiZWx9PC9UYWJsZUNlbGw+XG4gICAgICAgICAgKSl9XG4gICAgICAgIDwvVGFibGVSb3c+XG4gICAgICA8L1RhYmxlSGVhZD5cbiAgICAgIDxUYWJsZUJvZHk+XG4gICAgICAgIHtyb3dzLmxlbmd0aCA9PT0gMCA/IChcbiAgICAgICAgICA8VGFibGVSb3c+XG4gICAgICAgICAgICA8VGFibGVDZWxsIGNvbFNwYW49e2NvbHVtbnMubGVuZ3RofT5ObyBpdGVtcyB5ZXQuPC9UYWJsZUNlbGw+XG4gICAgICAgICAgPC9UYWJsZVJvdz5cbiAgICAgICAgKSA6IChcbiAgICAgICAgICByb3dzLm1hcCgocm93LCBpbmRleCkgPT4gKFxuICAgICAgICAgICAgPFRhYmxlUm93IGtleT17cm93LmlkIHx8IGluZGV4fT5cbiAgICAgICAgICAgICAge2NvbHVtbnMubWFwKChjb2x1bW4pID0+IChcbiAgICAgICAgICAgICAgICA8VGFibGVDZWxsIGtleT17Y29sdW1uLmtleX0+e3Jvd1tjb2x1bW4ua2V5XSA/PyAn4oCUJ308L1RhYmxlQ2VsbD5cbiAgICAgICAgICAgICAgKSl9XG4gICAgICAgICAgICA8L1RhYmxlUm93PlxuICAgICAgICAgICkpXG4gICAgICAgICl9XG4gICAgICA8L1RhYmxlQm9keT5cbiAgICA8L1RhYmxlPlxuICA8L0JveD5cbik7XG5cbmV4cG9ydCBkZWZhdWx0IGZ1bmN0aW9uIEFkbWluRGFzaGJvYXJkKCkge1xuICBjb25zdCBbc3RhdGUsIHNldFN0YXRlXSA9IHVzZVN0YXRlKHsgbG9hZGluZzogdHJ1ZSwgZGF0YTogbnVsbCwgZXJyb3I6IG51bGwgfSk7XG5cbiAgdXNlRWZmZWN0KCgpID0+IHtcbiAgICBhcGlcbiAgICAgIC5nZXREYXNoYm9hcmQoKVxuICAgICAgLnRoZW4oKHJlc3BvbnNlKSA9PiB7XG4gICAgICAgIHNldFN0YXRlKHsgbG9hZGluZzogZmFsc2UsIGRhdGE6IHJlc3BvbnNlLmRhdGEsIGVycm9yOiBudWxsIH0pO1xuICAgICAgfSlcbiAgICAgIC5jYXRjaCgoZXJyb3IpID0+IHtcbiAgICAgICAgc2V0U3RhdGUoe1xuICAgICAgICAgIGxvYWRpbmc6IGZhbHNlLFxuICAgICAgICAgIGRhdGE6IG51bGwsXG4gICAgICAgICAgZXJyb3I6IGVycm9yLm1lc3NhZ2UgfHwgJ0NvdWxkIG5vdCBsb2FkIGRhc2hib2FyZCcsXG4gICAgICAgIH0pO1xuICAgICAgfSk7XG4gIH0sIFtdKTtcblxuICBpZiAoc3RhdGUubG9hZGluZykge1xuICAgIHJldHVybiAoXG4gICAgICA8Qm94IGZsZXggYWxpZ25JdGVtcz1cImNlbnRlclwiIGp1c3RpZnlDb250ZW50PVwiY2VudGVyXCIgaGVpZ2h0PVwiMTAwJVwiPlxuICAgICAgICA8TG9hZGVyIC8+XG4gICAgICA8L0JveD5cbiAgICApO1xuICB9XG5cbiAgaWYgKHN0YXRlLmVycm9yKSB7XG4gICAgcmV0dXJuIChcbiAgICAgIDxCb3ggc3R5bGU9e2NhcmRTdHlsZX0+XG4gICAgICAgIDxIND5EYXNoYm9hcmQgdW5hdmFpbGFibGU8L0g0PlxuICAgICAgICA8VGV4dD57c3RhdGUuZXJyb3J9PC9UZXh0PlxuICAgICAgPC9Cb3g+XG4gICAgKTtcbiAgfVxuXG4gIGNvbnN0IHtcbiAgICBzdGF0cyxcbiAgICByZWNlbnRVc2VycyA9IFtdLFxuICAgIHJlY2VudFdhaXRsaXN0Q29udGFjdHMgPSBbXSxcbiAgICBwZW5kaW5nS3ljUXVldWUgPSBbXSxcbiAgICByZWNlbnRQYXltZW50cyA9IFtdLFxuICB9ID0gc3RhdGUuZGF0YSB8fCB7fTtcblxuICByZXR1cm4gKFxuICAgIDxCb3ggZmxleCBmbGV4RGlyZWN0aW9uPVwiY29sdW1uXCIgZ2FwPVwieGxcIj5cbiAgICAgIDxCb3g+XG4gICAgICAgIDxIMj5PcGVyYXRpb25zIERhc2hib2FyZDwvSDI+XG4gICAgICAgIDxUZXh0IGNvbG9yPVwiZ3JleTYwXCI+R2VuZXJhdGVkIGF0IHtzdGF0ZS5kYXRhPy5nZW5lcmF0ZWRBdCB8fCAndW5rbm93bid9LjwvVGV4dD5cbiAgICAgIDwvQm94PlxuXG4gICAgICA8Qm94IGZsZXggZmxleFdyYXA9XCJ3cmFwXCIgZ2FwPVwibGdcIj5cbiAgICAgICAgPFN0YXRDYXJkIGxhYmVsPVwiVG90YWwgVXNlcnNcIiB2YWx1ZT17c3RhdHM/LnRvdGFsVXNlcnMgPz8gMH0gaGludD1cIlJlZ2lzdGVyZWQgYWNjb3VudHNcIiAvPlxuICAgICAgICA8U3RhdENhcmQgbGFiZWw9XCJBZG1pbiBVc2Vyc1wiIHZhbHVlPXtzdGF0cz8uYWRtaW5Vc2VycyA/PyAwfSBoaW50PVwiQmFja29mZmljZSBhY2Nlc3NcIiAvPlxuICAgICAgICA8U3RhdENhcmRcbiAgICAgICAgICBsYWJlbD1cIlBlbmRpbmcgS1lDXCJcbiAgICAgICAgICB2YWx1ZT17c3RhdHM/LnBlbmRpbmdLeWMgPz8gMH1cbiAgICAgICAgICBoaW50PVwiUGVuZGluZyBhbmQgcmVxdWlyZXMgcmV2aWV3XCJcbiAgICAgICAgLz5cbiAgICAgICAgPFN0YXRDYXJkIGxhYmVsPVwiVHJpcHNcIiB2YWx1ZT17c3RhdHM/LnRvdGFsVHJpcHMgPz8gMH0gaGludD1cIkN1cnJlbnQgdHJpcCBpbnZlbnRvcnlcIiAvPlxuICAgICAgICA8U3RhdENhcmRcbiAgICAgICAgICBsYWJlbD1cIldhaXRsaXN0IExlYWRzXCJcbiAgICAgICAgICB2YWx1ZT17c3RhdHM/LndhaXRsaXN0TGVhZHMgPz8gMH1cbiAgICAgICAgICBoaW50PVwiQ2FwdHVyZWQgcHJvc3BlY3RzXCJcbiAgICAgICAgLz5cbiAgICAgICAgPFN0YXRDYXJkXG4gICAgICAgICAgbGFiZWw9XCJHcm9zcyBSZXZlbnVlXCJcbiAgICAgICAgICB2YWx1ZT17Zm9ybWF0Q3VycmVuY3koc3RhdHM/Lmdyb3NzUmV2ZW51ZUFyc0NlbnRzKX1cbiAgICAgICAgICBoaW50PVwiQXV0aG9yaXplZCBhbmQgcGFpZCBBUlNcIlxuICAgICAgICAvPlxuICAgICAgICA8U3RhdENhcmQgbGFiZWw9XCJQYXlvdXRzIE9uIEhvbGRcIiB2YWx1ZT17c3RhdHM/LmhlbGRQYXlvdXRzID8/IDB9IGhpbnQ9XCJQZW5kaW5nIHJlbGVhc2VcIiAvPlxuICAgICAgICA8U3RhdENhcmQgbGFiZWw9XCJGYWlsZWQgRW1haWxzXCIgdmFsdWU9e3N0YXRzPy5mYWlsZWRFbWFpbHMgPz8gMH0gaGludD1cIkRlbGl2ZXJ5IGZhaWx1cmVzXCIgLz5cbiAgICAgIDwvQm94PlxuXG4gICAgICA8U2ltcGxlVGFibGVcbiAgICAgICAgdGl0bGU9XCJSZWNlbnQgVXNlcnNcIlxuICAgICAgICByb3dzPXtyZWNlbnRVc2Vyc31cbiAgICAgICAgY29sdW1ucz17W1xuICAgICAgICAgIHsga2V5OiAnZnVsbE5hbWUnLCBsYWJlbDogJ05hbWUnIH0sXG4gICAgICAgICAgeyBrZXk6ICdlbWFpbCcsIGxhYmVsOiAnRW1haWwnIH0sXG4gICAgICAgICAgeyBrZXk6ICd2ZXJpZmljYXRpb25TdGF0dXMnLCBsYWJlbDogJ1ZlcmlmaWNhdGlvbicgfSxcbiAgICAgICAgICB7IGtleTogJ2NyZWF0ZWRBdCcsIGxhYmVsOiAnQ3JlYXRlZCcgfSxcbiAgICAgICAgXX1cbiAgICAgIC8+XG5cbiAgICAgIDxTaW1wbGVUYWJsZVxuICAgICAgICB0aXRsZT1cIlBlbmRpbmcgS1lDIFF1ZXVlXCJcbiAgICAgICAgcm93cz17cGVuZGluZ0t5Y1F1ZXVlfVxuICAgICAgICBjb2x1bW5zPXtbXG4gICAgICAgICAgeyBrZXk6ICd1c2VySWQnLCBsYWJlbDogJ1VzZXInIH0sXG4gICAgICAgICAgeyBrZXk6ICdwdXJwb3NlJywgbGFiZWw6ICdQdXJwb3NlJyB9LFxuICAgICAgICAgIHsga2V5OiAnc3RhdHVzJywgbGFiZWw6ICdTdGF0dXMnIH0sXG4gICAgICAgICAgeyBrZXk6ICdjcmVhdGVkQXQnLCBsYWJlbDogJ0NyZWF0ZWQnIH0sXG4gICAgICAgIF19XG4gICAgICAvPlxuXG4gICAgICA8U2ltcGxlVGFibGVcbiAgICAgICAgdGl0bGU9XCJSZWNlbnQgUGF5bWVudHNcIlxuICAgICAgICByb3dzPXtyZWNlbnRQYXltZW50c31cbiAgICAgICAgY29sdW1ucz17W1xuICAgICAgICAgIHsga2V5OiAnaWQnLCBsYWJlbDogJ1BheW1lbnQnIH0sXG4gICAgICAgICAgeyBrZXk6ICdzdGF0dXMnLCBsYWJlbDogJ1N0YXR1cycgfSxcbiAgICAgICAgICB7IGtleTogJ2dyb3NzQW1vdW50QXJzJywgbGFiZWw6ICdBbW91bnQnIH0sXG4gICAgICAgICAgeyBrZXk6ICdlc2Nyb3dTdGF0dXMnLCBsYWJlbDogJ0VzY3JvdycgfSxcbiAgICAgICAgICB7IGtleTogJ2NyZWF0ZWRBdCcsIGxhYmVsOiAnQ3JlYXRlZCcgfSxcbiAgICAgICAgXX1cbiAgICAgIC8+XG5cbiAgICAgIDxTaW1wbGVUYWJsZVxuICAgICAgICB0aXRsZT1cIlJlY2VudCBXYWl0bGlzdCBDb250YWN0c1wiXG4gICAgICAgIHJvd3M9e3JlY2VudFdhaXRsaXN0Q29udGFjdHN9XG4gICAgICAgIGNvbHVtbnM9e1tcbiAgICAgICAgICB7IGtleTogJ25hbWUnLCBsYWJlbDogJ05hbWUnIH0sXG4gICAgICAgICAgeyBrZXk6ICdlbWFpbCcsIGxhYmVsOiAnRW1haWwnIH0sXG4gICAgICAgICAgeyBrZXk6ICdjaXR5JywgbGFiZWw6ICdDaXR5JyB9LFxuICAgICAgICAgIHsga2V5OiAnc3RhdHVzJywgbGFiZWw6ICdTdGF0dXMnIH0sXG4gICAgICAgICAgeyBrZXk6ICdjcmVhdGVkQXQnLCBsYWJlbDogJ0NyZWF0ZWQnIH0sXG4gICAgICAgIF19XG4gICAgICAvPlxuICAgIDwvQm94PlxuICApO1xufVxuIiwiQWRtaW5KUy5Vc2VyQ29tcG9uZW50cyA9IHt9XG5pbXBvcnQgQWRtaW5EYXNoYm9hcmQgZnJvbSAnLi4vc3JjL21vZHVsZXMvYWRtaW4vY29tcG9uZW50cy9kYXNoYm9hcmQnXG5BZG1pbkpTLlVzZXJDb21wb25lbnRzLkFkbWluRGFzaGJvYXJkID0gQWRtaW5EYXNoYm9hcmQiXSwibmFtZXMiOlsiYXBpIiwiQXBpQ2xpZW50IiwiY2FyZFN0eWxlIiwiYmFja2dyb3VuZCIsImJvcmRlciIsImJvcmRlclJhZGl1cyIsImJveFNoYWRvdyIsInBhZGRpbmciLCJmb3JtYXRDdXJyZW5jeSIsInZhbHVlIiwiSW50bCIsIk51bWJlckZvcm1hdCIsInN0eWxlIiwiY3VycmVuY3kiLCJtYXhpbXVtRnJhY3Rpb25EaWdpdHMiLCJmb3JtYXQiLCJTdGF0Q2FyZCIsImxhYmVsIiwiaGludCIsIlJlYWN0IiwiY3JlYXRlRWxlbWVudCIsIkJveCIsImZsZXhHcm93IiwibWluV2lkdGgiLCJMYWJlbCIsIkgyIiwibWFyZ2luVG9wIiwiVGV4dCIsImNvbG9yIiwiU2ltcGxlVGFibGUiLCJ0aXRsZSIsInJvd3MiLCJjb2x1bW5zIiwid2lkdGgiLCJINCIsIm1hcmdpbkJvdHRvbSIsIlRhYmxlIiwiVGFibGVIZWFkIiwiVGFibGVSb3ciLCJtYXAiLCJjb2x1bW4iLCJUYWJsZUNlbGwiLCJrZXkiLCJUYWJsZUJvZHkiLCJsZW5ndGgiLCJjb2xTcGFuIiwicm93IiwiaW5kZXgiLCJpZCIsIkFkbWluRGFzaGJvYXJkIiwic3RhdGUiLCJzZXRTdGF0ZSIsInVzZVN0YXRlIiwibG9hZGluZyIsImRhdGEiLCJlcnJvciIsInVzZUVmZmVjdCIsImdldERhc2hib2FyZCIsInRoZW4iLCJyZXNwb25zZSIsImNhdGNoIiwibWVzc2FnZSIsImZsZXgiLCJhbGlnbkl0ZW1zIiwianVzdGlmeUNvbnRlbnQiLCJoZWlnaHQiLCJMb2FkZXIiLCJzdGF0cyIsInJlY2VudFVzZXJzIiwicmVjZW50V2FpdGxpc3RDb250YWN0cyIsInBlbmRpbmdLeWNRdWV1ZSIsInJlY2VudFBheW1lbnRzIiwiZmxleERpcmVjdGlvbiIsImdhcCIsImdlbmVyYXRlZEF0IiwiZmxleFdyYXAiLCJ0b3RhbFVzZXJzIiwiYWRtaW5Vc2VycyIsInBlbmRpbmdLeWMiLCJ0b3RhbFRyaXBzIiwid2FpdGxpc3RMZWFkcyIsImdyb3NzUmV2ZW51ZUFyc0NlbnRzIiwiaGVsZFBheW91dHMiLCJmYWlsZWRFbWFpbHMiLCJBZG1pbkpTIiwiVXNlckNvbXBvbmVudHMiXSwibWFwcGluZ3MiOiI7Ozs7Ozs7RUFnQkEsTUFBTUEsR0FBRyxHQUFHLElBQUlDLGlCQUFTLEVBQUU7RUFFM0IsTUFBTUMsU0FBUyxHQUFHO0VBQ2hCQyxFQUFBQSxVQUFVLEVBQUUsU0FBUztFQUNyQkMsRUFBQUEsTUFBTSxFQUFFLG1CQUFtQjtFQUMzQkMsRUFBQUEsWUFBWSxFQUFFLE1BQU07RUFDcEJDLEVBQUFBLFNBQVMsRUFBRSxtQ0FBbUM7RUFDOUNDLEVBQUFBLE9BQU8sRUFBRTtFQUNYLENBQUM7RUFFRCxNQUFNQyxjQUFjLEdBQUlDLEtBQUssSUFDM0IsSUFBSUMsSUFBSSxDQUFDQyxZQUFZLENBQUMsT0FBTyxFQUFFO0VBQzdCQyxFQUFBQSxLQUFLLEVBQUUsVUFBVTtFQUNqQkMsRUFBQUEsUUFBUSxFQUFFLEtBQUs7RUFDZkMsRUFBQUEscUJBQXFCLEVBQUU7RUFDekIsQ0FBQyxDQUFDLENBQUNDLE1BQU0sQ0FBQyxDQUFDTixLQUFLLElBQUksQ0FBQyxJQUFJLEdBQUcsQ0FBQztFQUUvQixNQUFNTyxRQUFRLEdBQUdBLENBQUM7SUFBRUMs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
