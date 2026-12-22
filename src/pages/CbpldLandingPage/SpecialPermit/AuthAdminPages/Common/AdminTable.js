// /* eslint-disable padded-blocks */

import React, {
  useState,
  useEffect,
  useRef,
  useCallback,
  useMemo,
} from "react";
import {
  Table,
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  UncontrolledDropdown,
  DropdownToggle,
  DropdownMenu,
  DropdownItem,
  Badge,
} from "reactstrap";
import Swal from "sweetalert2";
import moment from "moment";
import axios from "axios";
import AttachmentModal from "../Modals/AttachmentModal";
import useSubmit from "hooks/Common/useSubmit";
import UploadPermitModal from "../Modals/UploadPermitModal";
import GeneratePermitModal from "../Modals/GeneratePermitModal";
import ReviewPurposeModal from "../Modals/ReviewPurposeModal";
import AmountModal from "../Modals/AmountModal";
import ReviewExemptionModal from "../Modals/ReviewExemptionModal";
import ImageViewer from "react-simple-image-viewer";
import RemarksModal from "../Modals/RemarksModal";
import ReturnRemarksModal from "../Modals/ReturnRemarksModal";
import Viewer from "react-viewer";
import {
  formateDateIntoString,
  updateTabNotification,
} from "common/utility/utilityFunction";
import { motion } from "motion/react";
import RequestForm from "../Printables/RequestForm";
import MayorsAndGoodMoralRequestForm from "../Printables/MayorsAndGoodMoralRequestForm";
import Pagination from "components/Pagination";
import {
  getTableData,
  SpecialPermitAdminSlice,
} from "features/SpecialPermitAdmin";
import { useDispatch, useSelector } from "react-redux";
import useGetImage from "hooks/Common/useGetImage";
import FileViewerModal from "../AdminControls/Modals/FileViewerModal";
import EditDurationModal from "../Dashboard/Modal/EditDurationModal";
import PaymentModal from "../../AuthClientPages/Modals/PaymentModal";
import { useSelectedPaymentDetails } from "hooks/Common/useSelectedPaymentDetails";
import UpdateEventModal from "../Modals/UpdateEventModal";
import UpdateOrNumberModal from "../Modals/UpdateOrNumberModal";
import ApplicationActivityModal from "../Modals/ApplicationActivityModal";

const AdminTable = ({ applicationType, status, activeTab, onReload }) => {
  const handleSubmit = useSubmit();
  const formikRef = useRef(null);
  const [isModalOpen, setIsModalOpen] = useState(false); // State for image viewer modal
  const [attachmentModal, setAttachmentModal] = useState(false);
  const [reviewPurposeModal, setreviewPurposeModal] = useState(false);
  const [reviewExemptionModal, setreviewExemptionModal] = useState(false);
  const [amountModal, setamountModal] = useState(false);
  const [remarksModal, setremarksModal] = useState(false);
  const [returnRemarksModal, setreturnRemarksModal] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState(null);
  const [selectedPaymentDetail, setSelectedPaymentDetail] = useState(null);
  const [refreshPage, setrefreshPage] = useState(false);
  const [generateModal, setgenerateModal] = useState(false);
  const [uploadModal, setuploadModal] = useState(false);
  const [specialPermitID, setspecialPermitID] = useState(null);
  const [purposeData, setpurposeData] = useState({});
  const [exemptionData, setexemptionData] = useState({});
  const [purposeOptions, setpurposeOptions] = useState();
  const [applicationId, setApplicationId] = useState(null);
  const [orderOfPaymentId, setorderOfPaymentId] = useState(null);
  const [name, setname] = useState(null);
  const [purpose, setpurpose] = useState(null);
  const [referenceNo, setreferenceNo] = useState(null);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [pdfViewer, setPdfViewer] = useState(false);
  const [openRequestFormModal, setOpenRequestFormModal] = useState(false);
  const [completedPermit, setCompletedPermit] = useState(null);
  const [updateDurationModal, setUpdateDurationModal] = useState(false);
  const [overTheCounterModal, setOverTheCounterModal] = useState(false);
  const [selectedRow, setSelectedRow] = useState([]);
  const [updateEventModal, setUpdateEventModal] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [updateOrNumberModal, setUpdateOrNumberModal] = useState(false);
  const [orNumber, setOrNumber] = useState(null);
  const [activityModal, setActivityModal] = useState(false);
  const [
    openMayorsAndGoodMoralRequestForm,
    setOpenMayorsAndGoodMoralRequestForm,
  ] = useState(false);
  const dispatch = useDispatch();
  const admin = useSelector((state) => state.specialPermitAdmin);
  const paymentDetails = useSelectedPaymentDetails(
    selectedRow,
    admin?.tableData?.data,
  );
  const filter = useSelector((state) => state.dateFilter);
  const params = useMemo(() => {
    return status === "completed"
      ? {
          ...filter.searchParams,
          status: status,
          permit_type: applicationType,
        }
      : { status: status, permit_type: applicationType };
  }, [applicationType]);
  const { isFetching, getImageHandle, currentImage } = useGetImage();
  const formatName = (name) => {
    const nameParts = name.split(" ");
    const firstName = nameParts[0]?.toUpperCase();
    const middleName = nameParts[1]?.[0]?.toUpperCase() + ".";
    const lastName = nameParts[2]?.toUpperCase();

    return `${firstName} ${middleName} ${lastName}`;
  };

  const toggleGenerateModal = () => {
    setgenerateModal(!generateModal);
  };
  const toggleOverTheCounterModal = () => {
    setOverTheCounterModal((prev) => !prev);
  };
  const toggleRemarksModal = useCallback(() => {
    setremarksModal((prev) => !prev);
  }, []);
  const toggleImageViewer = useCallback(() => {
    setIsViewerOpen((prev) => !prev);
  }, []);

  const toggleRefresh = useCallback(() => {
    setrefreshPage((prev) => !prev);
  }, []);

  const toggleAmountModal = () => {
    setamountModal(!amountModal);
  };
  const toggleUpdateModal = () => {
    setUpdateDurationModal(!updateDurationModal);
  };

  const toggleReturnRemarksModal = () => {
    setreturnRemarksModal(!returnRemarksModal);
  };
  const toggleUpdateEventModal = () => {
    setUpdateEventModal((prev) => !prev);
  };

  const toggleMayorsAndGoodMoralRequestModal = () => {
    setOpenMayorsAndGoodMoralRequestForm((prev) => !prev);
  };
  const toggleUpdateOrNumberModal = () => {
    setUpdateOrNumberModal((prev) => !prev);
  };
  const toggleActivityModal = () => {
    setActivityModal((prev) => !prev);
  };
  useEffect(() => {
    if (activeTab === "mayors_permit" || activeTab === "good_moral") {
      axios
        .get("api/get-purpose", {
          params: { permit_type: activeTab },
        })
        .then(
          (res) => {
            const options = res.data.map((options) => ({
              value: options.id,
              label: options.name,
            }));

            setpurposeOptions(options);
          },
          (error) => {
            console.log(error);
          },
        );
    }
  }, []);

  const togglePurposeModal = () => {
    setreviewPurposeModal(!reviewPurposeModal);
  };

  const toggleExemptionModal = () => {
    setreviewExemptionModal(!reviewExemptionModal);
  };
  useEffect(() => {
    if (applicationType === activeTab) {
      dispatch(getTableData(params));
      dispatch(SpecialPermitAdminSlice.actions.setParams(params));
    }
  }, [activeTab, refreshPage]);

  const handleViewAttachments = (uploadedFiles, paymentDetail = null) => {
    setSelectedFiles(uploadedFiles);
    setSelectedPaymentDetail(paymentDetail);
    setAttachmentModal(true);
  };
  const togglePdfViewer = () => {
    setPdfViewer((prev) => !prev);
  };
  const toggleAttachmentModal = () => {
    setAttachmentModal(!attachmentModal);
  };
  const toggleUploadModal = () => {
    setuploadModal(!uploadModal);
  };

  const dateOfEvent = (date, time) => {
    const newTime =
      time !== null ? moment(time, "h:mm A").format("h:mm A") : "";
    return formateDateIntoString(date) + " " + newTime;
  };
  const toggleRequestFormModal = () => {
    setOpenRequestFormModal((prev) => !prev);
  };
  const handleRowOnclick = (permit_id) => {
    const response = updateTabNotification(applicationType, permit_id, status);
  };
  const handleClickPermitStatus = async (id) => {
    handleSubmit(
      {
        url: "api/admin/disable-enable-permit",
        params: { special_permit_application_id: id },
        message: {
          title: "Are you sure you want change the status?",
        },
      },
      [],
      [toggleRefresh],
    );
  };
  return (
    <>
      {updateDurationModal && (
        <EditDurationModal
          openModal={updateDurationModal}
          toggleModal={toggleUpdateModal}
          specialPermitId={applicationId}
        />
      )}
      {updateEventModal && (
        <UpdateEventModal
          toggleModal={toggleUpdateEventModal}
          openModal={updateEventModal}
          initialData={selectedEvent}
          toggleRefresh={toggleRefresh}
        />
      )}

      <AttachmentModal
        toggleModal={toggleAttachmentModal}
        openModal={attachmentModal}
        uploadedFiles={selectedFiles}
        paymentDetail={selectedPaymentDetail}
        applicationType={applicationType}
        mainActiveTab={activeTab}
      />
      <RequestForm
        isOpen={openRequestFormModal}
        toggle={toggleRequestFormModal}
        applicationId={applicationId}
      />

      <MayorsAndGoodMoralRequestForm
        isOpen={openMayorsAndGoodMoralRequestForm}
        toggle={toggleMayorsAndGoodMoralRequestModal}
        applicationId={applicationId}
      />
      {pdfViewer && (
        <FileViewerModal
          fileUrl={completedPermit}
          isOpen={pdfViewer}
          toggle={togglePdfViewer}
        />
      )}
      {overTheCounterModal && (
        <PaymentModal
          toggleModal={toggleOverTheCounterModal}
          openModal={overTheCounterModal}
          applicationId={selectedRow}
          toggleRefresh={toggleRefresh}
          applicationType={applicationType}
          paymentDetails={paymentDetails}
        />
      )}
      {status === "pending" ? (
        <>
          <ReviewPurposeModal
            toggleModal={togglePurposeModal}
            openModal={reviewPurposeModal}
            purposeData={purposeData}
            purposeOptions={purposeOptions}
            toggleRefresh={toggleRefresh}
          />

          <ReviewExemptionModal
            toggleModal={toggleExemptionModal}
            openModal={reviewExemptionModal}
            exemptionData={exemptionData}
            toggleRefresh={toggleRefresh}
          />
          <AmountModal
            toggleModal={toggleAmountModal}
            openModal={amountModal}
            applicationId={applicationId}
            toggleRefresh={toggleRefresh}
            permitType={applicationType}
          />
          <RemarksModal
            toggleModal={toggleRemarksModal}
            openModal={remarksModal}
            applicationId={applicationId}
            toggleRefresh={toggleRefresh}
          />
        </>
      ) : null}

      {status === "for_payment_approval" ? (
        <>
          <ReturnRemarksModal
            toggleModal={toggleReturnRemarksModal}
            openModal={returnRemarksModal}
            orderOfPaymentId={orderOfPaymentId}
            toggleRefresh={toggleRefresh}
          />
        </>
      ) : null}

      {status === "for_signature" || status === "completed" ? (
        <>
          <GeneratePermitModal
            toggleModal={toggleGenerateModal}
            openModal={generateModal}
            permitType={applicationType}
            name={name}
            purpose={purpose}
            referenceNo={referenceNo}
            specialPermitID={specialPermitID}
          />

          <UploadPermitModal
            toggleModal={toggleUploadModal}
            openModal={uploadModal}
            special_permit_application_id={specialPermitID}
            activeTab={activeTab}
            toggleRefresh={toggleRefresh}
          />
        </>
      ) : null}
      {updateOrNumberModal && (
        <UpdateOrNumberModal
          openModal={updateOrNumberModal}
          toggleModal={toggleUpdateOrNumberModal}
          applicationId={applicationId}
          // applicationType={applicationType}
          toggleRefresh={toggleRefresh}
          orNumber={orNumber}
        />
      )}
      {activityModal && (
        <ApplicationActivityModal
          openModal={activityModal}
          toggleModal={toggleActivityModal}
          applicationId={applicationId}
        />
      )}

      <div className="tableFixHead">
        <div>
          {isViewerOpen && currentImage && isFetching === false && (
            <>
              <Viewer
                visible={isViewerOpen}
                onClose={toggleImageViewer}
                images={[{ src: currentImage, alt: "Attachment" }]}
                activeIndex={0}
                rotatable
                zoomable
                scalable
                attribute={false}
                zIndex={99999}
              />
            </>
          )}
        </div>

        <div>
          <Button
            color="primary"
            style={{ position: "absolute", right: "20px", top: "14px" }}
            onClick={() => {
              toggleRefresh();
              onReload?.();
            }}
          >
            <i className="mdi mdi-reload me-2 fs-5" />
            Reload
          </Button>
        </div>

        <Table>
          <thead
            className="table-light"
            style={{
              boxShadow: "0 2px 4px rgb(0,0,0,0.1)",
              zIndex: "1",
              position: "relative",
            }}
          >
            <tr>
              <th>#</th>
              {(status === "for_signature" || status === "completed") && (
                <th>Reference No</th>
              )}
              <th>Name</th>
              {applicationType === "mayors_permit" ||
              applicationType === "good_moral" ||
              applicationType === "occupational_permit" ? (
                <>
                  {applicationType === "mayors_permit" ||
                  applicationType === "good_moral" ? (
                    <>
                      <th>Purpose</th>
                      {applicationType === "good_moral" && (
                        <>
                          <th>Exemption</th>
                          <th>Exemption Status</th>
                        </>
                      )}
                    </>
                  ) : null}
                  <th>Sex</th>
                  <th>Email</th>
                </>
              ) : null}
              {status === "for_payment" ||
              status === "for_payment_approval" ||
              status === "returned" ? (
                <>
                  <th>Amount</th>
                </>
              ) : null}

              {applicationType === "event" ||
              applicationType === "motorcade" ||
              applicationType === "parade" ||
              applicationType === "recorrida" ||
              applicationType === "use_of_government_property" ? (
                <>
                  <th>Name of Requestor/Organization</th>
                  <th>Name of Event</th>
                  <th>Date From</th>
                  <th>Date To</th>
                </>
              ) : null}
              {status === "for_payment_approval" && <th>OR No.</th>}

              {status !== "for_payment_approval" &&
                status !== "returned" &&
                status !== "for_payment" && (
                  <>
                    <th>Attachment </th>
                  </>
                )}

              {status === "returned" || status === "declined" ? (
                <th>Remarks</th>
              ) : null}

              {status === "pending" ||
              status === "for_signature" ||
              status === "for_payment_approval" ||
              status === "completed" ||
              status === "for_payment" ? (
                <th>Actions</th>
              ) : null}
              {/* { ? <th>Actions</th> : null}
              { ? <th>Actions</th> : null} */}
            </tr>
          </thead>

          <tbody>
            {admin.getTableDataIsFetching ? (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>
                  Loading...
                </td>
              </tr>
            ) : admin?.tableData?.data?.length > 0 ? (
              admin?.tableData?.data?.map((application, index) => (
                <React.Fragment key={application.id}>
                  <tr
                    onClick={() => {
                      application?.mark_as_read
                        ? null
                        : handleRowOnclick(application.id);
                    }}
                    style={{
                      backgroundColor: application.disable ? "#ef53502a" : null,
                      borderColor: application.disable ? "#EF5350" : null,
                    }}
                  >
                    <td>{`${index + 1}`}</td>
                    {(status === "for_signature" || status === "completed") && (
                      <td>{application.reference_no}</td>
                    )}
                    <td>
                      {application.user?.fullname}{" "}
                      {application?.mark_as_read ? (
                        ""
                      ) : (
                        <Badge color="primary"> Unread</Badge>
                      )}
                    </td>
                    {applicationType === "mayors_permit" ||
                    applicationType === "good_moral" ||
                    applicationType === "occupational_permit" ? (
                      <>
                        {applicationType === "mayors_permit" ||
                        applicationType === "good_moral" ? (
                          <td>{application?.application_purpose?.name} </td>
                        ) : null}

                        {/* {applicationType === "good_moral" && (
                        <th>Name of Employer</th>
                      )} */}

                        {applicationType === "good_moral" && (
                          <>
                            <td>
                              {application.permit_application_exemption
                                ?.exempted_case_name
                                ? application.permit_application_exemption
                                    .exempted_case_name
                                : "N/A"}
                            </td>
                            <td>
                              {application.permit_application_exemption?.status
                                ? application.permit_application_exemption
                                    .status
                                : "N/A"}
                            </td>
                          </>
                        )}
                        <td>{application.user?.gender}</td>
                        <td>{application.user?.email}</td>
                        {/* <td>
                          {
                            application.user?.user_phone_numbers[0]
                              ?.phone_number
                          }
                        </td> */}
                      </>
                    ) : null}
                    {status === "for_payment" ||
                    status === "for_payment_approval" ||
                    status === "returned" ? (
                      <>
                        <td>{application.order_of_payment?.total_amount}</td>
                      </>
                    ) : null}
                    {applicationType === "event" ||
                    applicationType === "motorcade" ||
                    applicationType === "parade" ||
                    applicationType === "recorrida" ||
                    applicationType === "use_of_government_property" ? (
                      <>
                        <td>
                          {application?.requestor_name}{" "}
                          {application?.mark_as_read ? (
                            ""
                          ) : (
                            <Badge color="primary"> Unread</Badge>
                          )}
                        </td>
                        <td>{application?.event_name}</td>
                        <td>
                          {dateOfEvent(
                            application?.event_date_from,
                            application?.event_time_from,
                          )}
                        </td>
                        <td>
                          {dateOfEvent(
                            application?.event_date_to,
                            application?.event_time_to,
                          )}
                        </td>
                      </>
                    ) : null}
                    {applicationType === "occupational_permit" ? (
                      <>
                        <td>{application.application_purpose?.name}</td>

                        <td>{application.user?.gender}</td>
                        <td>{application.user?.email}</td>

                        <td>{application.user?.email}</td>
                      </>
                    ) : null}
                    {(status === "for_payment_approval" ||
                      status === "returned") && (
                      <td>
                        {application?.order_of_payment?.payment_detail?.or_no ||
                          "N/A"}
                      </td>
                    )}
                    {(status === "for_payment_approval" ||
                      status === "returned") && (
                      <td>
                        {application?.order_of_payment?.payment_detail
                          ?.payment_type === "online" ? (
                          <>
                            <Button
                              color="success"
                              className="me-2"
                              onClick={() => {
                                window.open(
                                  application?.order_of_payment?.payment_detail
                                    ?.attachment,
                                  "_blank",
                                );
                              }}
                            >
                              Official Receipt
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              color="success"
                              onClick={(e) => {
                                e.preventDefault();
                                getImageHandle({
                                  url: "api/admin/attachment",
                                  path: application?.order_of_payment
                                    ?.payment_detail?.attachment,
                                  showLoader: true,
                                });
                                toggleImageViewer();
                              }}
                            >
                              Attachment
                            </Button>
                          </>
                        )}
                      </td>
                    )}

                    {status !== "for_payment_approval" &&
                      status !== "returned" &&
                      status !== "for_payment" && (
                        <td>
                          <Button
                            color="success"
                            onClick={() =>
                              handleViewAttachments(
                                application.uploaded_file,
                                status === "completed"
                                  ? application?.order_of_payment
                                      ?.payment_detail
                                  : null,
                              )
                            }
                          >
                            Attachments
                          </Button>
                        </td>
                      )}

                    {status === "for_payment" && (
                      <td>
                        <div className="flex">
                          <UncontrolledDropdown
                            className="me-2"
                            direction="end"
                          >
                            <DropdownToggle caret color="primary">
                              Actions
                            </DropdownToggle>
                            <DropdownMenu
                              style={{
                                maxHeight: "200px",
                                overflowY: "auto",
                                zIndex: 1050, // High z-index to appear above
                                position: "absolute", // Ensure it's detached from parent
                              }}
                            >
                              <DropdownItem
                                color="success"
                                onClick={() =>
                                  handleViewAttachments(
                                    application.uploaded_file,
                                  )
                                }
                              >
                                Attachments
                              </DropdownItem>
                              <DropdownItem
                                color="success"
                                disabled={
                                  application?.order_of_payment
                                    ?.payment_on_progress === 1
                                }
                                onClick={(e) => {
                                  e.preventDefault();

                                  if (!application?.id) {
                                    console.error(
                                      "Application data is missing",
                                    );
                                    return;
                                  }

                                  if (
                                    application?.order_of_payment
                                      ?.payment_on_progress === 1
                                  ) {
                                    Swal.fire({
                                      icon: "info",
                                      title: "Processing Payment",
                                      text: "Your application payment is currently being processed. Please wait for further updates.",
                                      confirmButtonText: "OK",
                                    });
                                    return;
                                  }

                                  setSelectedRow([application?.id]);
                                  toggleOverTheCounterModal();
                                }}
                              >
                                Upload Payment
                              </DropdownItem>
                            </DropdownMenu>
                          </UncontrolledDropdown>
                        </div>
                      </td>
                    )}
                    {applicationType !== "occupational_permit" &&
                      status === "completed" && (
                        <>
                          <td>
                            <div className="d-flex align-items-center flex-nowrap">
                              <UncontrolledDropdown
                                className="me-2"
                                direction="end"
                              >
                                <DropdownToggle caret color="primary">
                                  Actions
                                </DropdownToggle>
                                <DropdownMenu
                                  style={{
                                    maxHeight: "200px",
                                    overflowY: "auto",
                                    zIndex: 1050, // High z-index to appear above
                                    position: "absolute", // Ensure it's detached from parent
                                  }}
                                >
                                  <DropdownItem
                                    onClick={() => {
                                      togglePdfViewer();
                                      setCompletedPermit(
                                        application?.complete_special_permit
                                          ?.file,
                                      );
                                    }}
                                  >
                                    Generated Permit
                                  </DropdownItem>
                                  <DropdownItem
                                    onClick={() => {
                                      toggleUploadModal();
                                      setspecialPermitID(application?.id);
                                    }}
                                  >
                                    Re-Upload
                                  </DropdownItem>
                                  <DropdownItem
                                    onClick={() => {
                                      toggleUpdateModal();
                                      setApplicationId(application?.id);
                                    }}
                                  >
                                    Update Permit Duration
                                  </DropdownItem>
                                  <DropdownItem
                                    onClick={() => {
                                      if (
                                        applicationType === "good_moral" ||
                                        applicationType === "mayors_permit"
                                      ) {
                                        toggleMayorsAndGoodMoralRequestModal();
                                        setApplicationId(application.id);
                                      } else {
                                        toggleRequestFormModal();
                                        setApplicationId(application.id);
                                      }
                                    }}
                                  >
                                    View Request Form
                                  </DropdownItem>
                                </DropdownMenu>
                              </UncontrolledDropdown>
                              <Button
                                color="info"
                                className="ms-2"
                                title="View Activity"
                                onClick={() => {
                                  setApplicationId(application?.id);
                                  toggleActivityModal();
                                }}
                              >
                                <i className="mdi mdi-history fs-5"></i>
                              </Button>
                            </div>
                          </td>
                        </>
                      )}
                    {status === "returned" || status === "declined" ? (
                      <td>
                        {application.status_histories
                          ? application.status_histories?.[0]?.remarks
                          : "N/A"}
                      </td>
                    ) : null}
                    {status === "pending" ? (
                      <td>
                        <div
                          style={{
                            display: "flex",
                            // justifyContent: "space-between",
                          }}
                        >
                          <UncontrolledDropdown
                            className="me-2"
                            direction="end"
                          >
                            <DropdownToggle
                              caret
                              color="primary"
                              disabled={!!application.disable}
                            >
                              Actions
                            </DropdownToggle>
                            <DropdownMenu
                              style={{
                                maxHeight: "200px",
                                overflowY: "auto",
                                zIndex: 1050, // High z-index to appear above
                                position: "absolute", // Ensure it's detached from parent
                              }}
                            >
                              <DropdownItem
                                onClick={() => {
                                  if (
                                    application.permit_application_exemption &&
                                    application.permit_application_exemption
                                      ?.status === "pending"
                                  ) {
                                    Swal.fire({
                                      title: "Review Discount",
                                      text: "Please review exemption before proceeding.",
                                      icon: "warning",
                                      confirmButtonText: "Okay",
                                    });
                                    return;
                                  }
                                  if (
                                    application.application_purpose?.type ===
                                    "temporary"
                                  ) {
                                    Swal.fire({
                                      title: "Review Purpose",
                                      text: "Please review purpose before proceeding.",
                                      icon: "warning",
                                      confirmButtonText: "Okay",
                                    });
                                    return;
                                  }

                                  setApplicationId(application?.id);
                                  toggleAmountModal();
                                }}
                              >
                                Proceed To Order of Payment
                              </DropdownItem>

                              {application.application_purpose?.type ===
                              "temporary" ? (
                                <DropdownItem
                                  onClick={() => {
                                    togglePurposeModal();
                                    setpurposeData(
                                      application.application_purpose,
                                    );

                                    setpurposeData((prevState) => {
                                      return {
                                        ...prevState,
                                        ...application.application_purpose,
                                        application_id: application.id,
                                      };
                                    });
                                  }}
                                >
                                  Review Purpose
                                </DropdownItem>
                              ) : null}

                              {application.permit_application_exemption &&
                                (application.permit_application_exemption
                                  ?.status === "pending" ? (
                                  <DropdownItem
                                    onClick={() => {
                                      toggleExemptionModal();
                                      setexemptionData(
                                        application.permit_application_exemption,
                                      );
                                    }}
                                  >
                                    Review Exemption
                                  </DropdownItem>
                                ) : null)}

                              <DropdownItem
                                onClick={() => {
                                  toggleRemarksModal();
                                  setApplicationId(application?.id);
                                }}
                              >
                                Return
                              </DropdownItem>
                              <DropdownItem
                                onClick={() => {
                                  if (
                                    applicationType === "good_moral" ||
                                    applicationType === "mayors_permit"
                                  ) {
                                    toggleMayorsAndGoodMoralRequestModal();
                                    setApplicationId(application.id);
                                  } else {
                                    toggleRequestFormModal();
                                    setApplicationId(application.id);
                                  }
                                }}
                              >
                                View Request Form
                              </DropdownItem>
                            </DropdownMenu>
                          </UncontrolledDropdown>
                          <Button
                            color="warning"
                            onClick={() =>
                              handleClickPermitStatus(application.id)
                            }
                          >
                            <i
                              className="mdi mdi-eye fs-5"
                              style={{ cursor: "pointer" }}
                            ></i>
                          </Button>
                        </div>
                      </td>
                    ) : null}
                    {status === "for_signature" ? (
                      <td>
                        <div
                          style={{
                            display: "flex",
                            // justifyContent: "space-between",
                          }}
                        >
                          <div style={{ paddingRight: "10px" }}>
                            <Button
                              color="warning"
                              style={{ width: "90px" }}
                              onClick={() => {
                                toggleGenerateModal();
                                setname(
                                  formatName(application?.user?.fullname),
                                );
                                setpurpose(
                                  application?.application_purpose?.name?.toUpperCase(),
                                );
                                setreferenceNo(application?.reference_no);

                                setspecialPermitID(application?.id);
                              }}
                            >
                              Generate
                            </Button>
                          </div>
                          <div style={{ paddingRight: "10px" }}>
                            <Button
                              color="primary"
                              style={{ width: "90px" }}
                              onClick={() => {
                                toggleUploadModal();
                                setspecialPermitID(application?.id);
                              }}
                            >
                              Upload
                            </Button>
                          </div>
                          {(applicationType === "event" ||
                            applicationType === "motorcade" ||
                            applicationType === "motorcade" ||
                            applicationType === "parade" ||
                            applicationType === "recorrida" ||
                            applicationType ===
                              "use_of_government_property") && (
                            <div>
                              <Button
                                color="warning"
                                outline
                                onClick={() => {
                                  setSelectedEvent(application);
                                  toggleUpdateEventModal();
                                }}
                              >
                                <i className="fas fa-pen-nib"></i>
                              </Button>
                            </div>
                          )}
                        </div>
                      </td>
                    ) : null}
                    {status === "for_payment_approval" ? (
                      <td>
                        <UncontrolledDropdown className="me-2" direction="end">
                          <DropdownToggle caret color="primary">
                            Actions
                          </DropdownToggle>
                          <DropdownMenu
                            style={{
                              maxHeight: "200px",
                              overflowY: "auto",
                              zIndex: 1050, // High z-index to appear above
                              position: "absolute", // Ensure it's detached from parent
                            }}
                          >
                            <DropdownItem
                              onClick={() => {
                                handleSubmit(
                                  {
                                    url: "api/admin/approve-payment",

                                    message: {
                                      title:
                                        "Are you sure you want to Proceed?",
                                      failedTitle: "FAILED",
                                      success: "Success!",
                                      error: "unknown error occured",
                                    },
                                    params: {
                                      order_of_payment_id:
                                        application?.order_of_payment?.id,
                                    },
                                  },
                                  [],
                                  [toggleRefresh],
                                );
                              }}
                            >
                              Approve
                            </DropdownItem>

                            <DropdownItem
                              onClick={() => {
                                toggleReturnRemarksModal();
                                setorderOfPaymentId(
                                  application?.order_of_payment?.id,
                                );
                              }}
                            >
                              Return
                            </DropdownItem>
                            <DropdownItem
                              onClick={() => {
                                toggleUpdateOrNumberModal();
                                setOrNumber(
                                  application?.order_of_payment?.payment_detail
                                    ?.or_no,
                                );
                                setApplicationId(application?.id);
                              }}
                            >
                              Update OR Number
                            </DropdownItem>
                          </DropdownMenu>
                        </UncontrolledDropdown>
                      </td>
                    ) : null}
                  </tr>
                </React.Fragment>
              ))
            ) : (
              <tr>
                <td colSpan="7" style={{ textAlign: "center" }}>
                  No applications found.
                </td>
              </tr>
            )}
          </tbody>
        </Table>
        <Pagination
          dataProps={admin.tableData}
          setDataProps={SpecialPermitAdminSlice.actions.setDataProps}
          setShowLoading={SpecialPermitAdminSlice.actions.setShowLoading}
          isLoading={admin.getTableDataIsFetching}
          params={params}
        />
      </div>
    </>
  );
};

export default AdminTable;
