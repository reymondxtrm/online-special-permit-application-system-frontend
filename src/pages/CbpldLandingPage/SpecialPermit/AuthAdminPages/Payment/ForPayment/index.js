/* eslint-disable padded-blocks */
import React, { useEffect, useState, useMemo } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  CardBody,
  CardHeader,
  Button,
  Label,
  Nav,
  NavItem,
  Dropdown,
  DropdownItem,
  DropdownToggle,
  DropdownMenu,
  NavLink,
  TabContent,
  TabPane,
  CardTitle,
  CardText,
  Navbar,
  NavbarBrand,
  NavbarToggler,
  Collapse,
  Badge,
} from "reactstrap";
import Breadcrumbs from "components/Common/Breadcrumb";
import Select from "react-select";
import { useDispatch, useSelector } from "react-redux";
import Tab from "react-bootstrap/Tab";
import axios from "axios";
import Tabs from "react-bootstrap/Tabs";
import classnames from "classnames";

import Pagination from "components/Pagination";
import AdminTable from "../../Common/AdminTable";
import OccupationalTables from "../../Common/OccupationalTables";
import DashboardFilters from "pages/Dashboard/dashboardFilters";
import {
  getCompanyOccupatinalData,
  getIndividualOccupationalApplications,
  getTableData,
} from "features/SpecialPermitAdmin";
const Dashboard = () => {
  const dispatch = useDispatch();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("good_moral");
  const [childTab, setChildTab] = useState("individual");
  const [newCounts, setNewCounts] = useState({
    mayors_permit: 0,
    good_moral: 0,
    event: 0,
    motorcade: 0,
    parade: 0,
    recorrida: 0,
    use_of_government_property: 0,
    occupational_permit: 0,
  });

  const action = useMemo(() => {
    if (activeTab === "occupational" && childTab === "company") {
      return getCompanyOccupatinalData;
    } else if (activeTab === "occupational" && childTab === "individual") {
      return getIndividualOccupationalApplications;
    } else {
      return getTableData;
    }
  }, [activeTab, childTab]);

  const handleTabSelect = (key) => {
    setActiveTab(key);
  };
  const options = [
    { value: 1, label: "2023" },
    { value: 2, label: "2024" },
  ];
  const opcr = useSelector((state) => state.opcr);

  const toggleModal = () => {
    setIsModalOpen(!isModalOpen);
  };

  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);

  const toggleupdateModal = () => {
    setIsUpdateModalOpen(!isUpdateModalOpen);
  };

  const [newMfoModal, setNewMfoModal] = useState(false);
  const toggleNewMfoModal = () => {
    setNewMfoModal(!newMfoModal);
  };
  const handleSelectChildTab = (key) => {
    setChildTab(key);
  };
  useEffect(() => {
    const channel = echo.channel("special-permit-for_payment");
    const handler = (event) => {
      const { documentType, count } = event;

      // Only update state if value actually changes to avoid extra renders

      setNewCounts((prevCounts) => {
        return { ...prevCounts, [documentType]: count };
      });
    };
    channel.listen(".document.stage_moved", handler);

    return () => {
      try {
        channel.stopListening(".document.stage_moved", handler);
        echo.leaveChannel("special-permit-for_payment");
      } catch (err) {}
    };
  }, []);
  const [countsReload, setCountsReload] = useState(0);
  const reloadCounts = () => setCountsReload((n) => n + 1);
  useEffect(() => {
    const fetchInitialCounts = async () => {
      try {
        const response = await axios.get(
          "api/admin/special-permit/all-counts",
          { params: { status_id: 2 } },
        );

        if (response && response.data) {
          setNewCounts((prev) => {
            const updatedCounts = { ...prev };

            response?.data?.forEach((item) => {
              updatedCounts[item.code] = item.total;
            });

            return updatedCounts;
          });
        }
      } catch (error) {
        console.error("Error fetching initial counts:", error);
      }
    };
    fetchInitialCounts();
  }, [countsReload]);

  return (
    <React.Fragment>
      <div className="page-content">
        <Container fluid>
          <Breadcrumbs
            title="Special Permit"
            breadcrumbItem="Initial Action Applications"
          />
          <Row>
            <Col xs="12">
              <Card>
                <CardBody>
                  <DashboardFilters
                    action={action}
                    tableParams={{
                      permit_type: activeTab,
                      status: "for_payment",
                      type: childTab || "",
                    }}
                  />
                </CardBody>
              </Card>
            </Col>
          </Row>

          <Row>
            <Col xs="12">
              <Card>
                <CardBody>
                  <Tabs
                    // defaultActiveKey="mayorsCertificate"

                    className="mb-3"
                    activeKey={activeTab}
                    onSelect={handleTabSelect}
                  >
                    <Tab
                      eventKey="mayors_permit"
                      title={
                        <>
                          MAYORS CERTIFICATE{" "}
                          {newCounts.mayors_permit !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.mayors_permit}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "mayors_permit" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"mayors_permit"}
                        />
                      ) : null}
                    </Tab>
                    <Tab
                      eventKey="good_moral"
                      title={
                        <>
                          GOOD MORAL{" "}
                          {newCounts.good_moral !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.good_moral}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "good_moral" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"good_moral"}
                        />
                      ) : null}
                    </Tab>
                    <Tab
                      eventKey="event"
                      title={
                        <>
                          EVENT{" "}
                          {newCounts.event !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.event}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "event" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"event"}
                        />
                      ) : null}
                    </Tab>

                    <Tab
                      eventKey="motorcade"
                      title={
                        <>
                          MOTORCADE{" "}
                          {newCounts.motorcade !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.motorcade}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "motorcade" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"motorcade"}
                        />
                      ) : null}
                    </Tab>

                    <Tab
                      eventKey="parade"
                      title={
                        <>
                          PARADE{" "}
                          {newCounts.parade !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.parade}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "parade" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"parade"}
                        />
                      ) : null}
                    </Tab>
                    <Tab
                      eventKey="recorrida"
                      title={
                        <>
                          RECORRIDA{" "}
                          {newCounts.recorrida !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.recorrida}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "recorrida" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"recorrida"}
                        />
                      ) : null}
                    </Tab>

                    <Tab
                      eventKey="use_of_government_property"
                      title={
                        <>
                          USE OF GOVERNMENT PROPERTY{" "}
                          {newCounts.use_of_government_property !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.use_of_government_property}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      {activeTab === "use_of_government_property" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"use_of_government_property"}
                        />
                      ) : null}
                    </Tab>
                    {/* <Tab
                      eventKey="occupational_permit"
                      title="OCCUPATIONAL PERMIT"
                    >
                      {activeTab === "occupational_permit" ? (
                        <AdminTable
                          onReload={reloadCounts}
                          status={"for_payment"}
                          activeTab={activeTab}
                          applicationType={"occupational_permit"}
                        />
                      ) : null}
                    </Tab> */}
                    <Tab
                      eventKey="occupational"
                      title={
                        <>
                          OCCUPATIONAL PERMIT{" "}
                          {newCounts.occupational_permit !== 0 && (
                            <Badge color="danger" className="ms-1">
                              {newCounts.occupational_permit}
                            </Badge>
                          )}
                        </>
                      }
                    >
                      <OccupationalTables
                        status={"for_payment"}
                        motherTab={activeTab}
                        childTab={childTab}
                        handleSelectChildTab={handleSelectChildTab}
                      />
                    </Tab>
                  </Tabs>
                </CardBody>
              </Card>
            </Col>
          </Row>
        </Container>
      </div>
    </React.Fragment>
  );
};

export default Dashboard;
