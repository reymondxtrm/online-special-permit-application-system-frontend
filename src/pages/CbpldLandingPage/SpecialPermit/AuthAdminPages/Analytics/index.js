import Breadcrumb from "components/Common/Breadcrumb";
import React, { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import ReactApexChart from "react-apexcharts";
import moment from "moment";
import {
  Alert,
  Card,
  CardBody,
  CardTitle,
  Col,
  Container,
  Progress,
  Row,
  Spinner,
  Table,
} from "reactstrap";
import Filters, { getRange } from "./Filter";
import {
  getSpecialPermitAnalyticsData,
  SpecialPermitAdminSlice,
} from "features/SpecialPermitAdmin";
import DownloadButton from "./DownloadButton";

// "00:36:35" -> "36m 35s"
const formatDuration = (time) => {
  if (!time) return "—";
  const [h, m, s] = time.split(":").map(Number);
  return h ? `${h}h ${m}m` : `${m}m ${s}s`;
};

const StatCard = ({ label, value, note }) => (
  <Col sm="6" xl="3">
    <Card className="h-100 mb-0">
      <CardBody>
        <p className="text-muted mb-2">{label}</p>
        <h4 className="mb-1">{value}</h4>
        <p className="text-muted mb-0">{note}</p>
      </CardBody>
    </Card>
  </Col>
);

const Analytics = () => {
  const dispatch = useDispatch();
  const {
    analyticsData,
    getAnalyticsDataIsFetching: isFetching,
    getAnalyticsDataFailed: failed,
    filter_date_from,
    filter_date_to,
  } = useSelector((state) => state.specialPermitAdmin);

  useEffect(() => {
    const params = {
      type: { value: 2, label: "Good Moral" },
      ...getRange("month"),
    };
    dispatch(getSpecialPermitAnalyticsData(params));
    dispatch(SpecialPermitAdminSlice.actions.setFilters(params));
  }, []);

  const data = analyticsData || {};
  const perDay = {};
  (data.day || []).forEach((day, i) => {
    perDay[moment(day, "DD MMM YYYY").format("YYYY-MM-DD")] =
      data.total_applications[i];
  });

  // Every day in the range, including days with no permits
  const chartData = [];
  const end = moment.utc(filter_date_to);
  for (
    const d = moment.utc(filter_date_from);
    d.isSameOrBefore(end);
    d.add(1, "day")
  ) {
    chartData.push([d.valueOf(), perDay[d.format("YYYY-MM-DD")] || 0]);
  }

  const total = data.total_number_transaction || 0;
  const activeDays = Object.values(perDay).filter(Boolean).length;

  const purposes = (data.count_by_purpose || [])
    .map(({ name, data: counts }) => ({
      name,
      counts,
      count: counts.reduce((sum, n) => sum + n, 0),
    }))
    .filter((p) => p.count > 0)
    .sort((a, b) => b.count - a.count);
  const purposeTotal = purposes.reduce((sum, p) => sum + p.count, 0);
  const percent = (count) => Math.round((count / purposeTotal) * 100);
  const top = purposes[0];

  const rows = Object.keys(perDay)
    .filter((date) => perDay[date])
    .sort()
    .reverse()
    .map((date) => {
      const i = (data.purpose_date || []).indexOf(date);
      return {
        date,
        count: perDay[date],
        purpose: purposes
          .filter((p) => p.counts[i])
          .map((p) =>
            p.counts[i] > 1 ? `${p.name} (${p.counts[i]})` : p.name,
          )
          .join(", "),
      };
    });

  return (
    <div className="page-content">
      <Container fluid>
        <Breadcrumb title="Special Permit" breadcrumbItem="Analytics" />
        <Card>
          <CardBody className="d-flex flex-wrap justify-content-between align-items-end gap-3">
            <Filters
              action={getSpecialPermitAnalyticsData}
              updateFilter={SpecialPermitAdminSlice.actions.setFilters}
            />
            <DownloadButton />
          </CardBody>
        </Card>

        {isFetching ? (
          <div className="text-center py-5">
            <Spinner color="primary">Loading</Spinner>
          </div>
        ) : failed ? (
          <Alert color="danger">
            The analytics could not be loaded. Please try again.
          </Alert>
        ) : (
          <>
            <h5 className="font-size-15 mb-3">
              {data.permit_type}
              {filter_date_from &&
                ` · ${moment(filter_date_from).format("D MMM YYYY")} – ${moment(
                  filter_date_to,
                ).format("D MMM YYYY")}`}
            </h5>
            <Row className="g-3 mb-4">
              <StatCard
                label="Permits issued"
                value={total}
                note="completed in range"
              />
              <StatCard
                label="Average turnaround"
                value={total ? formatDuration(data.average) : "—"}
                note="approval to printing"
              />
              <StatCard
                label="Active days"
                value={activeDays}
                note={`${
                  activeDays ? (total / activeDays).toFixed(1) : 0
                } permits per active day`}
              />
              <StatCard
                label="Top purpose"
                value={top ? top.name : "—"}
                note={
                  top
                    ? `${top.count} of ${purposeTotal} permits (${percent(top.count)}%)`
                    : "no purpose data"
                }
              />
            </Row>

            <Card>
              <CardBody>
                <CardTitle>Permits issued per day</CardTitle>
                <ReactApexChart
                  type="bar"
                  height={280}
                  series={[{ name: "Permits", data: chartData }]}
                  options={{
                    chart: { toolbar: { show: false }, zoom: { enabled: false } },
                    colors: ["#556ee6"],
                    dataLabels: { enabled: false },
                    xaxis: { type: "datetime" },
                    yaxis: {
                      min: 0,
                      forceNiceScale: true,
                      labels: { formatter: (v) => Math.round(v) },
                    },
                    tooltip: { x: { format: "dd MMM yyyy" } },
                    grid: { borderColor: "#f1f1f1" },
                  }}
                />
              </CardBody>
            </Card>

            <Row>
              {purposes.length > 0 && (
                <Col xl="6">
                  <Card>
                    <CardBody>
                      <CardTitle className="mb-3">Count by purpose</CardTitle>
                      {purposes.map((p) => (
                        <div key={p.name} className="mb-3">
                          <div className="d-flex justify-content-between mb-1">
                            <span>{p.name}</span>
                            <strong>
                              {p.count} · {percent(p.count)}%
                            </strong>
                          </div>
                          <Progress
                            value={percent(p.count)}
                            color="primary"
                            aria-label={p.name}
                          />
                        </div>
                      ))}
                    </CardBody>
                  </Card>
                </Col>
              )}
              <Col xl={purposes.length > 0 ? "6" : "12"}>
                <Card>
                  <CardBody>
                    <CardTitle className="mb-3">Daily breakdown</CardTitle>
                    <div className="table-responsive" style={{ maxHeight: 360 }}>
                      <Table className="mb-0">
                        <thead>
                          <tr>
                            <th>Date</th>
                            {purposes.length > 0 && <th>Purpose</th>}
                            <th className="text-end">Permits</th>
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((row) => (
                            <tr key={row.date}>
                              <td>{moment(row.date).format("DD MMM YYYY")}</td>
                              {purposes.length > 0 && <td>{row.purpose}</td>}
                              <td className="text-end">{row.count}</td>
                            </tr>
                          ))}
                          {rows.length === 0 && (
                            <tr>
                              <td colSpan="3" className="text-center text-muted">
                                No permits issued in this range.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </Table>
                    </div>
                  </CardBody>
                </Card>
              </Col>
            </Row>
          </>
        )}
      </Container>
    </div>
  );
};
export default Analytics;
