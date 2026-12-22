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
import axios from "axios";
import { USER_PRIVACY } from "assets/data/data";
import * as Yup from "yup";
import useGetImage from "hooks/Common/useGetImage";
import ImageViewer from "react-simple-image-viewer";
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

// index = slot in useImageCompressor's error/file arrays (0 is exemption_proof)
const REQUIRED_DOCS = [
  { name: "police_clearance", label: "Police Clearance", index: 1 },
  {
    name: "community_tax_certificate",
    label: "Community Tax Certificate",
    index: 2,
  },
  { name: "barangay_clearance", label: "Barangay Clearance", index: 3 },
  { name: "fiscal_clearance", label: "Fiscal Clearance", index: 4 },
  { name: "court_clearance", label: "Court Clearance", index: 5 },
];

function GoodMoralModal({
  openModal,
  toggleModal,
  isUpdate,
  specialPermitApplicationId,
  toggleRefresh,
}) {
  const handleSubmit = useSubmit();
  const formikRef = useRef(null);
  const [purposeOptions, setpurposeOptions] = useState([]);
  const [otherPurpose, setotherPurpose] = useState(false);
  const [discountOptions, setdiscountOptions] = useState([]);
  const [proceed, setIsProceed] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState({});
  const [existingData, setExistingData] = useState({});
  const [isViewingOpen, setIsViewingOpen] = useState(false);
  const { currentImage, getImageHandle, isFetching } = useGetImage();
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

  useEffect(() => {
    if (openModal) {
      axios
        .get("api/get-purpose", {
          params: { permit_type: "good_moral" },
        })
        .then(
          (res) => {
            const options = res.data.map((options) => ({
              value: options.id,
              label: options.name,
            }));
            const updatedOptions = [{ value: 0, label: "Others" }, ...options];
            setpurposeOptions(updatedOptions);
          },
          (error) => {
            console.log(error);
          }
        );
    }
  }, [openModal]);

  useEffect(() => {
    if (!openModal || !isUpdate) return;
    axios
      .get("api/client/get-single-occupational/permit-application", {
        params: { special_permit_application_id: specialPermitApplicationId },
      })
      .then((res) => {
        let data = res.data;
        let purposeValue = null;
        let otherPurposeValue = "";
        if (data?.application_purpose?.type === "temporary") {
          purposeValue = { value: 0, label: "Others" };
          otherPurposeValue = data?.application_purpose?.name || "";
        } else {
          purposeValue =
            purposeOptions?.find(
              (item) => item.value === data?.application_purpose?.id
            ) || null;
        }
        const exemptionCaseValue =
          discountOptions?.find(
            (opt) => opt.value === data?.permitApplicationExemption?.id
          ) || null;

        setExistingData({
          purpose: purposeValue,
          other_purpose: otherPurposeValue,
          hasExemptionCase: !!data?.permitApplicationExemption,
          exemptionCase: exemptionCaseValue,
          exemptionAttachment: data?.exemption_attachment || null,
        });

        setUploadedFiles(data?.uploaded_files || {});
      })
      .catch((error) => console.log(error));
  }, [
    openModal,
    isUpdate,
    specialPermitApplicationId,
    purposeOptions,
    discountOptions,
  ]);

  useEffect(() => {
    if (!openModal) {
      setpurposeOptions([]);
      setotherPurpose(false);
      setdiscountOptions([]);

      if (formikRef.current) {
        formikRef.current.resetForm();
      }
    }
  }, [openModal]);

  const toggleIsViewerOpen = () => {
    setIsViewingOpen((prev) => !prev);
  };

  useEffect(() => {
    if (openModal) {
      axios
        .get("api/client/get/exempted-cases", {
          params: { permit_type: "good_moral" },
        })
        .then(
          (res) => {
            const options = res.data.map((options) => ({
              value: options.id,
              label: options.name,
            }));
            setdiscountOptions(options);
          },
          (error) => {
            console.log(error);
          }
        );
    }
  }, [openModal]);

  useEffect(() => {
    setotherPurpose(Boolean(existingData?.other_purpose));
  }, [existingData]);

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

  const getFormData = (object) => {
    const formData = new FormData();
    Object.keys(object).forEach((key) => {
      if (object[key] instanceof File || object[key] instanceof Blob) {
        formData.append(key, object[key]);
      } else if (Array.isArray(object[key])) {
        object[key].forEach((item) => formData.append(`${key}[]`, item));
      } else if (typeof object[key] === "object" && object[key] !== null) {
        formData.append(key, JSON.stringify(object[key]));
      } else {
        formData.append(key, object[key]);
      }
    });
    return formData;
  };

  const IMAGE_SIZE = 2 * 1024 * 1024;
  const SUPPORTED_IMAGE_FORMATS = [
    "image/jpeg",
    "image/png",
    "image/jpg",
    "application/pdf",
  ];

  const fileValidationOptional = Yup.mixed()
    .nullable()
    .test(
      "fileFormat",
      "Only image and Pdf files are allowed",
      (value) => !value || SUPPORTED_IMAGE_FORMATS.includes(value.type)
    );

  const fileValidationRequired = Yup.mixed()
    .required("File is required")
    .test(
      "fileFormat",
      "Only image and Pdf files are allowed",
      (value) => value && SUPPORTED_IMAGE_FORMATS.includes(value.type)
    );

  const validationSchema = Yup.object().shape({
    purpose: Yup.object().nullable().required("Purpose is required"),

    other_purpose: Yup.string().when("purpose", {
      is: (purpose) => purpose?.label === "Others",
      then: (schema) => schema.required("Please specify other purpose"),
      otherwise: (schema) => schema.notRequired(),
    }),

    exemption: Yup.object()
      .nullable()
      .when("is_exempted", {
        is: true,
        then: (schema) => schema.required("Exempted case is required"),
        otherwise: (schema) => schema.notRequired(),
      }),

    // proof is optional only when an exemption (with its proof) is already saved
    exemption_proof: Yup.mixed().when("is_exempted", {
      is: true,
      then: () =>
        existingData?.hasExemptionCase
          ? fileValidationOptional
          : fileValidationRequired,
      otherwise: (schema) => schema.notRequired(),
    }),

    police_clearance: isUpdate
      ? fileValidationOptional
      : fileValidationRequired,
    community_tax_certificate: isUpdate
      ? fileValidationOptional
      : fileValidationRequired,
    barangay_clearance: isUpdate
      ? fileValidationOptional
      : fileValidationRequired,
    fiscal_clearance: isUpdate
      ? fileValidationOptional
      : fileValidationRequired,
    court_clearance: isUpdate ? fileValidationOptional : fileValidationRequired,
  });

  const viewExisting = (path) => {
    getImageHandle({
      path,
      url: "api/client/attachment",
      showLoader: true,
    });
    toggleIsViewerOpen();
  };

  const renderDocRow = (
    props,
    { name, label, hint, index, accept, existingPath = uploadedFiles?.[name] }
  ) => (
    <DocumentRow
      key={name}
      label={label}
      hint={hint}
      accept={accept}
      file={props.values[name]}
      hasExisting={isUpdate && existingPath}
      disabled={isCompressing}
      warning={compressionErrors[index]}
      error={props.touched[name] && props.errors[name]}
      onSelect={(e) => handleFileChange(e, name, index, props)}
      onRemove={() => {
        removeImage(index);
        props.setFieldValue(name, null);
      }}
      onView={() => viewExisting(existingPath)}
    />
  );

  return (
    <React.Fragment>
      {isViewingOpen && !isFetching && currentImage && (
        <ImageViewer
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
        toggle={toggleModal}
        fade={true}
        backdrop="static"
        className="modal-dialog-centered pf-dialog"
        modalClassName="pf-modal"
        unmountOnClose
      >
        <PermitModalHeader
          icon="mdi-account-check-outline"
          eyebrow={isUpdate ? "Update request" : "Certificate request"}
          title="Good Moral Certificate"
          description="Choose a purpose and upload your clearances. We'll review them before issuing the certificate."
          toggle={toggleModal}
        />
        <Formik
          innerRef={formikRef}
          enableReinitialize
          validateOnChange={true}
          validateOnBlur={true}
          validationSchema={validationSchema}
          initialValues={{
            type: "good_moral",
            purpose: existingData?.purpose || null,
            is_exempted: Boolean(existingData?.hasExemptionCase),
            exemption: existingData?.exemptionCase || null,
            other_purpose: existingData?.other_purpose || "",
            police_clearance: null,
            community_tax_certificate: null,
            barangay_clearance: null,
            fiscal_clearance: null,
            exemption_proof: null,
            court_clearance: null,
          }}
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
              !props.values.purpose && "a purpose",
              otherPurpose &&
                !props.values.other_purpose?.trim() &&
                "the other purpose",
              props.values.is_exempted &&
                !props.values.exemption &&
                "the exempted case",
              props.values.is_exempted &&
                !existingData?.hasExemptionCase &&
                !props.values.exemption_proof &&
                "the exemption proof",
              missingDocs > 0 &&
                `${missingDocs} clearance${missingDocs > 1 ? "s" : ""}`,
              !proceed && "the declaration",
            ].filter(Boolean);

            return (
              <>
                <ModalBody>
                  <Form>
                    <DocumentProgress
                      uploaded={provided}
                      total={requiredNames.length}
                    />

                    <FormGroup className="mb-4">
                      <Label className="pf-label">
                        Purpose <span className="text-danger">*</span>
                      </Label>
                      <div
                        className={
                          props.touched.purpose && props.errors.purpose
                            ? "is-invalid"
                            : ""
                        }
                      >
                        <Select
                          isClearable
                          name="purpose"
                          value={props.values.purpose}
                          options={purposeOptions}
                          placeholder="Select a purpose"
                          onChange={(selectedOption) => {
                            setotherPurpose(selectedOption?.label === "Others");

                            props.setValues({
                              ...props.values,
                              purpose: selectedOption || null,
                              is_exempted: false,
                              exemption_proof: null,
                              exemption: null,
                            });
                          }}
                          onBlur={() => props.setFieldTouched("purpose", true)}
                        />
                      </div>
                      {props.touched.purpose && props.errors.purpose && (
                        <FormFeedback className="d-block">
                          {props.errors.purpose}
                        </FormFeedback>
                      )}
                    </FormGroup>

                    {otherPurpose && (
                      <FormGroup className="mb-4">
                        <Label className="pf-label">
                          Specify Other Purpose{" "}
                          <span className="text-danger">*</span>
                        </Label>
                        <Input
                          type="text"
                          name="other_purpose"
                          placeholder="Enter other purpose"
                          value={props.values.other_purpose}
                          onChange={props.handleChange}
                          onBlur={props.handleBlur}
                          invalid={
                            props.touched.other_purpose &&
                            Boolean(props.errors.other_purpose)
                          }
                        />
                        <FormFeedback>
                          {props.errors.other_purpose}
                        </FormFeedback>
                      </FormGroup>
                    )}

                    {discountOptions && discountOptions?.length > 0 ? (
                      <div
                        className="rounded-3 p-3 mb-4"
                        style={{
                          border: `1px solid ${
                            props.values.is_exempted ? "#93c5fd" : "#e2e8f0"
                          }`,
                          backgroundColor: props.values.is_exempted
                            ? "#eff6ff"
                            : "#f8fafc",
                          transition: "all .15s ease",
                        }}
                      >
                        <Row>
                          <Col>
                            <FormGroup noMargin={!props.values.is_exempted}>
                              {/* button instead of a native checkbox: mouse clicks
                                  on native checkboxes don't reach them in this app (same as AmountModal) */}
                              <Button
                                id="is_exempted"
                                type="button"
                                role="checkbox"
                                aria-checked={props.values.is_exempted}
                                color="link"
                                className="p-0 d-inline-flex align-items-center gap-1 fw-semibold text-decoration-none text-dark shadow-none"
                                onClick={() =>
                                  props.setValues({
                                    ...props.values,
                                    is_exempted: !props.values.is_exempted,
                                    exemption: null,
                                    exemption_proof: null,
                                  })
                                }
                              >
                                <i
                                  className={`mdi ${
                                    props.values.is_exempted
                                      ? "mdi-checkbox-marked text-primary"
                                      : "mdi-checkbox-blank-outline text-secondary"
                                  } font-size-18`}
                                />
                                Exempted
                              </Button>
                            </FormGroup>
                          </Col>
                        </Row>
                        {props.values.is_exempted && (
                          <Row>
                            <Col>
                              <FormGroup noMargin={!props.values.exemption}>
                                <Label>
                                  Exempted Cases{" "}
                                  <span className="text-danger">*</span>
                                </Label>
                                <div
                                  className={
                                    props.touched.exemption &&
                                    props.errors.exemption
                                      ? "is-invalid"
                                      : ""
                                  }
                                >
                                  <Select
                                    isClearable
                                    name="exemption"
                                    value={props.values.exemption}
                                    options={discountOptions}
                                    onChange={(opt) =>
                                      props.setFieldValue(
                                        "exemption",
                                        opt || null
                                      )
                                    }
                                    onBlur={() =>
                                      props.setFieldTouched("exemption", true)
                                    }
                                  />
                                </div>
                                {props.touched.exemption &&
                                  props.errors.exemption && (
                                    <FormFeedback className="d-block">
                                      {props.errors.exemption}
                                    </FormFeedback>
                                  )}
                              </FormGroup>
                            </Col>
                          </Row>
                        )}
                        {props.values.is_exempted && props?.values?.exemption && (
                          <div className="mt-3">
                            <Label className="pf-label">
                              Proof of exemption{" "}
                              {!existingData?.hasExemptionCase && (
                                <span className="text-danger">*</span>
                              )}
                            </Label>
                            <DocumentList>
                              {renderDocRow(props, {
                                name: "exemption_proof",
                                label: "Exemption proof",
                                hint: "Upload an image as proof for exemption",
                                accept: "image/*",
                                index: 0,
                                existingPath: existingData?.exemptionAttachment,
                              })}
                            </DocumentList>
                          </div>
                        )}
                      </div>
                    ) : null}

                    <FormSection
                      title="Clearances"
                      required={!isUpdate}
                      hint="PDF, JPG or PNG"
                    >
                      <DocumentList>
                        {REQUIRED_DOCS.map((doc) => renderDocRow(props, doc))}
                      </DocumentList>
                    </FormSection>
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
                    const errors = await formikRef.current?.validateForm();

                    formikRef.current?.setTouched({
                      purpose: true,
                      other_purpose: true,
                      is_exempted: true,
                      exemption: true,
                      exemption_proof: true,
                      police_clearance: true,
                      community_tax_certificate: true,
                      barangay_clearance: true,
                      fiscal_clearance: true,
                      court_clearance: true,
                    });

                    if (errors && Object.keys(errors).length > 0) {
                      console.log("Validation errors:", errors);
                      return;
                    }

                    if (proceed) {
                      const isExempted = Boolean(
                        formikRef?.current?.values?.is_exempted
                      );
                      const formik = {
                        purpose: formikRef?.current?.values?.purpose,
                        exemption_id: isExempted
                          ? formikRef?.current?.values?.exemption?.value || null
                          : null,
                        barangay_clearance:
                          formikRef?.current?.values?.barangay_clearance,
                        community_tax_certificate:
                          formikRef?.current?.values?.community_tax_certificate,
                        court_clearance:
                          formikRef?.current?.values?.court_clearance,
                        exemption_proof: isExempted
                          ? formikRef?.current?.values?.exemption_proof
                          : null,
                        fiscal_clearance:
                          formikRef?.current?.values?.fiscal_clearance,
                        other_purpose:
                          formikRef?.current?.values?.other_purpose,
                        police_clearance:
                          formikRef?.current?.values?.police_clearance,
                        type: formikRef?.current?.values?.type,
                        special_permit_application_id:
                          specialPermitApplicationId,
                      };

                      const formData = getFormData(formik);

                      handleSubmit(
                        {
                          url: isUpdate
                            ? "api/client/special-permit/good-moral/update"
                            : "api/client/special-permit/good-moral",
                          headers: {
                            "Content-Type": "multipart/form-data",
                          },
                          message: {
                            title: "Are you sure you want to Proceed?",
                            failedTitle: "FAILED",
                            success: "Success!",
                            error: "unknown error occured",
                          },
                          params: formData,
                        },
                        [],
                        [toggleModal, toggleRefresh]
                      );
                    }
                  }}
                />
              </>
            );
          }}
        </Formik>
      </Modal>
    </React.Fragment>
  );
}

export default GoodMoralModal;
