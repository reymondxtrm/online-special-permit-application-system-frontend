import React, { useState, useRef, useEffect } from "react";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Form,
  Row,
  Col,
  Input,
  Label,
  FormGroup,
  FormFeedback,
} from "reactstrap";
import Select from "react-select";
import { Formik } from "formik";
import useSubmit from "hooks/Common/useSubmit";
import { USER_PRIVACY } from "assets/data/data";
import axios from "axios";
import useGetImage from "hooks/Common/useGetImage";
import * as Yup from "yup";
import ReactSimpleImageViewer from "react-simple-image-viewer";
import useImageCompressor from "hooks/Common/useImageCompressor";
import {
  PermitModalHeader,
  DocumentProgress,
  FormSection,
  DocumentList,
  DocumentRow,
  DeclarationBox,
  PermitModalFooter,
  countProvided,
} from "./PermitForm";

// index = slot in useImageCompressor's error/file arrays
const REQUIRED_DOCS = [
  { name: "request_letter", label: "Request Letter", index: 0 },
];

const OPTIONAL_DOCS = [
  {
    name: "traffic_assistance_form",
    label: "Traffic Assistance Form",
    index: 2,
  },
  {
    name: "route_plan",
    label: "Route Plan",
    hint: "Approved by CTTMD",
    index: 1,
  },
];

function UseOfGovernmentPropertyModal({
  openModal,
  toggleModal,
  isUpdate = false,
  specialPermitApplicationId = null,
  toggleRefresh,
}) {
  const handleSubmit = useSubmit();
  const formikRef = useRef(null);
  const [proceed, setIsProceed] = useState(false);
  const [propertyOptions, setPropertyOptions] = useState([]);
  const [existingData, setExistingData] = useState({});
  const [uploadedFiles, setUploadedFiles] = useState({});
  const { getImageHandle, currentImage, isFetching } = useGetImage();
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const toggleIsViewerOpen = () => {
    setIsViewerOpen((prev) => !prev);
  };
  const [loadingExisting, setLoadingExisting] = useState(false);
  const {
    compressedFiles,
    isCompressing,
    errors: compressionErrors,
    handleImageChange,
    removeImage,
  } = useImageCompressor({
    maxSizeMB: 2,
    maxWidthOrHeight: 1920,
  });
  const getFormData = (object) => {
    const formData = new FormData();
    Object.keys(object).forEach((key) => {
      const val = object[key];

      if (val instanceof File || val instanceof Blob) {
        formData.append(key, val);
      } else if (Array.isArray(val)) {
        val.forEach((item) => formData.append(`${key}[]`, item));
      } else if (typeof val === "object" && val !== null) {
        formData.append(key, JSON.stringify(val));
      } else {
        formData.append(key, val);
      }
    });
    return formData;
  };

  useEffect(() => {
    if (openModal) {
      const fetch = async () => {
        try {
          const response = await axios.get("api/get-government-property");
          if (response) {
            const options = response.data.map((item) => ({
              value: item.id,
              label: item.name,
            }));
            setPropertyOptions(options);
          }
        } catch (error) {
          console.log(error);
        }
      };
      fetch();
    }
  }, [openModal]);

  const handleFileChange = async (e, fieldName, index, props) => {
    const file = e.currentTarget.files[0];
    if (!file) return;
    if (file.type.startsWith("image")) {
      const compressed = await handleImageChange(e, index);
      if (compressed) {
        props.setFieldValue(fieldName, compressed);
        props.setFieldTouched(fieldName, true, false);
      }
    } else {
      props.setFieldValue(fieldName, file);
      props.setFieldTouched(fieldName, true, false);
    }
  };
  const UseOfGovernmentPropertySchema = Yup.object().shape({
    requestor_name: Yup.string()
      .trim()
      .required("Name of Requestor / Organization is required"),

    name_of_property: Yup.string().required("Government property is required"),

    event_name: Yup.string().trim().required("Name of Event is required"),

    event_date_from: Yup.string().required("Start date is required"),

    event_date_to: Yup.string()
      .required("End date is required")
      .test(
        "date-check",
        "End date must be later than start date",
        function (value) {
          const { event_date_from } = this.parent;
          if (!event_date_from || !value) return true;
          return new Date(value) >= new Date(event_date_from);
        }
      ),

    event_time_from: Yup.string().required("Start time is required"),

    event_time_to: Yup.string().required("End time is required"),

    // Fixed file validation
    request_letter: Yup.mixed().test(
      "request_letter_required",
      "Request letter is required",
      function (value) {
        if (isUpdate && uploadedFiles?.request_letter) return true;
        return value !== null && value !== undefined;
      }
    ),
  });

  useEffect(() => {
    if (openModal && isUpdate) {
      const fetchExistingApplication = async () => {
        try {
          setLoadingExisting(true);
          const res = await axios.get(
            "api/client/get-single-permmit-application",
            {
              params: {
                special_permit_application_id: specialPermitApplicationId,
              },
            }
          );
          const d = res.data.data;

          setExistingData({
            requestor_name: d.requestor_name || "",
            name_of_property: d.name_of_property || "",
            event_name: d.event_name || "",
            event_date_from: d.event_date_from || "",
            event_date_to: d.event_date_to || "",
            event_time_from: d.event_time_from || "",
            event_time_to: d.event_time_to || "",
          });
          setUploadedFiles(d.uploaded_file || {});
          setLoadingExisting(false);
        } catch (err) {
          console.error(err);
          setLoadingExisting(false);
        }
      };
      fetchExistingApplication();
    }
  }, [isUpdate, openModal, specialPermitApplicationId]);

  const initialValues = {
    type: "event",
    requestor_name: existingData?.requestor_name || "",
    name_of_property: existingData?.name_of_property || "",
    event_name: existingData?.event_name || "",
    event_date_from: existingData?.event_date_from || "",
    event_date_to: existingData?.event_date_to || "",
    event_time_from: existingData?.event_time_from || "",
    event_time_to: existingData?.event_time_to || "",

    surname: existingData?.surname || "",
    first_name: existingData?.first_name || "",
    middle_initial: existingData?.middle_initial || "",
    suffix: existingData?.suffix || "",
    sex: existingData?.sex || "",
    email: existingData?.email || "",
    contact_no: existingData?.contact_no || "",
    province: existingData?.province || "",
    city: existingData?.city || "",
    barangay: existingData?.barangay || "",
    additional_address: existingData?.additional_address || "",

    request_letter: null,
    route_plan: null,
    traffic_assistance_form: null,
    official_receipt: null,

    or_no: existingData?.or_no || "",
    paid_amount: existingData?.paid_amount || "",
  };

  if (!openModal) return null;

  const renderDocRow = (props, { name, label, hint, index }) => (
    <DocumentRow
      key={name}
      label={label}
      hint={hint}
      file={props.values[name]}
      hasExisting={isUpdate && uploadedFiles?.[name]}
      disabled={isCompressing}
      warning={compressionErrors[index]}
      error={props.touched[name] && props.errors[name]}
      onSelect={(e) => handleFileChange(e, name, index, props)}
      onRemove={() => {
        removeImage(index);
        props.setFieldValue(name, null);
      }}
      onView={() => {
        getImageHandle({
          path: uploadedFiles?.[name],
          url: "api/client/attachment",
          showLoader: true,
        });
        toggleIsViewerOpen();
      }}
    />
  );

  return (
    <React.Fragment>
      {isViewerOpen && !isFetching && currentImage && (
        <ReactSimpleImageViewer
          src={[currentImage]}
          currentIndex={0}
          onClose={toggleIsViewerOpen}
          backgroundStyle={{
            backgroundColor: "rgba(0,0,0,0.8)",
            zIndex: 9999,
          }}
          closeOnClickOutside={true}
          disableZoom={false}
        />
      )}
      <Modal
        isOpen={openModal}
        toggle={() => {
          toggleModal();
        }}
        backdrop="static"
        className="modal-dialog-centered pf-dialog"
        modalClassName="pf-modal"
        unmountOnClose
      >
        <PermitModalHeader
          icon="mdi-office-building-outline"
          eyebrow={isUpdate ? "Update request" : "Permit request"}
          title="Use of Government Property"
          description="Tell us how you'll use the property and upload the request letter. We'll review it before issuing the permit."
          toggle={toggleModal}
        />

        {loadingExisting ? (
          <ModalBody>
            <p>Loading...</p>
          </ModalBody>
        ) : (
          <Formik
            innerRef={formikRef}
            initialValues={initialValues}
            enableReinitialize={true}
            validationSchema={UseOfGovernmentPropertySchema}
            onSubmit={handleSubmit}
          >
            {(props) => {
              const requiredNames = REQUIRED_DOCS.map((d) => d.name);
              const provided = countProvided(
                requiredNames,
                props.values,
                isUpdate ? uploadedFiles : null
              );
              const missingDocs = requiredNames.length - provided;
              const missing = [
                [
                  "requestor_name",
                  "name_of_property",
                  "event_name",
                  "event_date_from",
                  "event_date_to",
                  "event_time_from",
                  "event_time_to",
                ].some((f) => !String(props.values[f] ?? "").trim()) &&
                  "the event details",
                missingDocs > 0 &&
                  `${missingDocs} requirement${missingDocs > 1 ? "s" : ""}`,
                !proceed && "the declaration",
              ].filter(Boolean);

              return (
                <>
                  <ModalBody>
                    <Form>
                      <Row>
                        <Col>
                          <FormGroup>
                            <Label>Name of Requestor / Organization</Label>
                            <Input
                              name="requestor_name"
                              value={props.values.requestor_name}
                              onChange={props.handleChange}
                              onBlur={props.handleBlur}
                              invalid={
                                props.touched.requestor_name &&
                                Boolean(props.errors.requestor_name)
                              }
                            />
                            <FormFeedback>
                              {props.errors.requestor_name}
                            </FormFeedback>
                          </FormGroup>

                          <FormGroup>
                            <Label>Name of Government Property</Label>

                            <Select
                              options={propertyOptions}
                              placeholder="Select a property.."
                              value={propertyOptions.find(
                                (option) =>
                                  option.label === props.values.name_of_property
                              )}
                              onChange={(selected) =>
                                props.setFieldValue(
                                  "name_of_property",
                                  selected.label
                                )
                              }
                              onBlur={() =>
                                props.setFieldTouched("name_of_property", true)
                              }
                              styles={{
                                control: (base) => ({
                                  ...base,
                                  borderColor:
                                    props.touched.name_of_property &&
                                    props.errors.name_of_property
                                      ? "#dc3545"
                                      : base.borderColor,
                                }),
                              }}
                            />
                            {props.touched.name_of_property &&
                              props.errors.name_of_property && (
                                <div
                                  className="text-danger mt-1"
                                  style={{ fontSize: "80%" }}
                                >
                                  {props.errors.name_of_property}
                                </div>
                              )}
                          </FormGroup>

                          <FormGroup>
                            <Label>Name of Event</Label>
                            <Input
                              name="event_name"
                              value={props.values.event_name}
                              onChange={props.handleChange}
                              onBlur={props.handleBlur}
                              invalid={
                                props.touched.event_name &&
                                Boolean(props.errors.event_name)
                              }
                            />
                            <FormFeedback>
                              {props.errors.event_name}
                            </FormFeedback>
                          </FormGroup>

                          <Row>
                            <Col md={6}>
                              <FormGroup>
                                <Label>Date (From)</Label>
                                <Input
                                  type="date"
                                  name="event_date_from"
                                  value={props.values.event_date_from}
                                  onChange={props.handleChange}
                                  onBlur={props.handleBlur}
                                  invalid={
                                    props.touched.event_date_from &&
                                    Boolean(props.errors.event_date_from)
                                  }
                                />
                                <FormFeedback>
                                  {props.errors.event_date_from}
                                </FormFeedback>
                              </FormGroup>
                            </Col>
                            <Col md={6}>
                              <FormGroup>
                                <Label>Date (To)</Label>
                                <Input
                                  type="date"
                                  name="event_date_to"
                                  value={props.values.event_date_to}
                                  onChange={props.handleChange}
                                  onBlur={props.handleBlur}
                                  invalid={
                                    props.touched.event_date_to &&
                                    Boolean(props.errors.event_date_to)
                                  }
                                />
                                <FormFeedback>
                                  {props.errors.event_date_to}
                                </FormFeedback>
                              </FormGroup>
                            </Col>
                          </Row>

                          <Row>
                            <Col md={6}>
                              <FormGroup>
                                <Label>Start Time</Label>
                                <Input
                                  type="time"
                                  name="event_time_from"
                                  value={props.values.event_time_from}
                                  onChange={props.handleChange}
                                  onBlur={props.handleBlur}
                                  invalid={
                                    props.touched.event_time_from &&
                                    Boolean(props.errors.event_time_from)
                                  }
                                />
                                <FormFeedback>
                                  {props.errors.event_time_from}
                                </FormFeedback>
                              </FormGroup>
                            </Col>
                            <Col md={6}>
                              <FormGroup>
                                <Label>End Time</Label>
                                <Input
                                  type="time"
                                  name="event_time_to"
                                  value={props.values.event_time_to}
                                  onChange={props.handleChange}
                                  onBlur={props.handleBlur}
                                  invalid={
                                    props.touched.event_time_to &&
                                    Boolean(props.errors.event_time_to)
                                  }
                                />
                                <FormFeedback>
                                  {props.errors.event_time_to}
                                </FormFeedback>
                              </FormGroup>
                            </Col>
                          </Row>
                          <FormSection
                            title="Requirements"
                            required={!isUpdate}
                            hint="PDF, JPG or PNG"
                          >
                            <DocumentList>
                              {REQUIRED_DOCS.map((doc) =>
                                renderDocRow(props, doc)
                              )}
                            </DocumentList>
                          </FormSection>

                          <FormSection
                            title="Supporting documents"
                            hint="Optional · only if they apply to you"
                          >
                            <DocumentList>
                              {OPTIONAL_DOCS.map((doc) =>
                                renderDocRow(props, doc)
                              )}
                            </DocumentList>
                          </FormSection>
                        </Col>
                      </Row>
                    </Form>

                    <DeclarationBox checked={proceed} onChange={setIsProceed} />
                  </ModalBody>
                  <PermitModalFooter
                    missing={missing}
                    onCancel={toggleModal}
                    submitDisabled={!proceed || isCompressing}
                    submitLabel={
                      isCompressing
                        ? "Compressing..."
                        : isUpdate
                        ? "Update request"
                        : "Submit request"
                    }
                    onSubmit={async () => {
                      // Validate form before submitting
                      const errors = await formikRef.current.validateForm();
                      formikRef.current.setTouched({
                        requestor_name: true,
                        name_of_property: true,
                        event_name: true,
                        event_date_from: true,
                        event_date_to: true,
                        event_time_from: true,
                        event_time_to: true,
                        request_letter: true,
                        route_plan: true,
                        traffic_assistance_form: true,
                      });

                      if (Object.keys(errors).length > 0) {
                        return;
                      }

                      const params = {
                        ...formikRef.current.values,
                        special_permit_application_id:
                          specialPermitApplicationId,
                      };
                      const formData = getFormData(params);

                      const url = isUpdate
                        ? "api/client/special-permit/use-of-government-property/update"
                        : "api/client/special-permit/use-of-government-property";

                      handleSubmit(
                        {
                          url,
                          headers: { "Content-Type": "multipart/form-data" },
                          message: {
                            title: isUpdate
                              ? "Update Application?"
                              : "Are you sure you want to Proceed?",
                            failedTitle: "FAILED",
                            success: isUpdate
                              ? "Updated successfully!"
                              : "Success!",
                            error: "Unknown error occurred",
                          },
                          params: formData,
                        },
                        [],
                        [toggleModal, toggleRefresh]
                      );
                    }}
                  />
                </>
              );
            }}
          </Formik>
        )}
      </Modal>
    </React.Fragment>
  );
}

export default UseOfGovernmentPropertyModal;
