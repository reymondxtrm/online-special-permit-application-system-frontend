import React, { useState, useRef, useEffect } from "react";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Table,
  Badge,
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
import useGetImage from "hooks/Common/useGetImage";
import ImageViewer from "react-simple-image-viewer";
import * as Yup from "yup";
import BasicInputField from "components/Forms/BasicInputField";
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
  { name: "police_clearance", label: "Police Clearance", index: 0 },
  {
    name: "community_tax_certificate",
    label: "Community Tax Certificate",
    index: 1,
  },
  { name: "barangay_clearance", label: "Barangay Clearance", index: 2 },
  { name: "fiscal_clearance", label: "Fiscal Clearance", index: 3 },
  { name: "court_clearance", label: "Court Clearance", index: 4 },
];

const OPTIONAL_DOCS = [
  {
    name: "certificate_of_ordination",
    label: "Certificate of Ordination",
    hint: "For religious ministers",
    index: 5,
  },
  {
    name: "s_e_c_certificate",
    label: "SEC Registration",
    hint: "For registered businesses and organizations",
    index: 6,
  },
];

export const createMayorsCertificateSchema = (isUpdate) =>
  Yup.object().shape({
    purpose: Yup.object().nullable().required("Purpose is required"),

    other_purpose: Yup.string().when("purpose", {
      is: (purpose) => purpose?.label === "Others",
      then: Yup.string().trim().required("Other purpose is required"),
      otherwise: Yup.string().nullable(),
    }),

    police_clearance: isUpdate
      ? Yup.mixed()
          .nullable()
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              !value ||
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          )
      : Yup.mixed()
          .required("Police clearance is required")
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              value &&
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          ),

    community_tax_certificate: isUpdate
      ? Yup.mixed()
          .nullable()
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              !value ||
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          )
      : Yup.mixed()
          .required("Community tax certificate is required")
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              value &&
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          ),

    barangay_clearance: isUpdate
      ? Yup.mixed()
          .nullable()
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              !value ||
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          )
      : Yup.mixed()
          .required("Barangay clearance is required")
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              value &&
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          ),

    fiscal_clearance: isUpdate
      ? Yup.mixed()
          .nullable()
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              !value ||
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          )
      : Yup.mixed()
          .required("Fiscal clearance is required")
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              value &&
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          ),

    court_clearance: isUpdate
      ? Yup.mixed()
          .nullable()
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              !value ||
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          )
      : Yup.mixed()
          .required("Court clearance is required")
          .test(
            "fileType",
            "Only image and PDF files are allowed",
            (value) =>
              value &&
              [
                "image/jpeg",
                "image/png",
                "image/jpg",
                "application/pdf",
              ].includes(value.type)
          ),
  });

function MayorsCertificateModal({
  openModal,
  toggleModal,
  isUpdate = false,
  specialPermitApplicationId,
  toggleRefresh,
}) {
  const handleSubmit = useSubmit();
  const formikRef = useRef(null);
  const [purposeOptions, setpurposeOptions] = useState();
  const [otherPurpose, setotherPurpose] = useState(false);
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

  const toggleIsViewerOpen = () => {
    setIsViewingOpen((prev) => !prev);
  };

  useEffect(() => {
    setotherPurpose(Boolean(existingData?.other_purpose));
  }, [existingData]);

  useEffect(() => {
    if (openModal) {
      axios
        .get("api/get-purpose", {
          params: { permit_type: "mayors_permit" },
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
    if (openModal && isUpdate) {
      axios
        .get("api/client/get-single-occupational/permit-application", {
          params: { special_permit_application_id: specialPermitApplicationId },
        })
        .then(
          (res) => {
            let data = res.data;

            setExistingData(() => {
              if (data?.application_purpose?.type === "temporary") {
                data = {
                  ...data,
                  other_purpose: data?.application_purpose?.name,
                  purpose: { value: 0, label: "Others" },
                };
              } else {
                data = {
                  ...data,
                  purpose: purposeOptions?.find(
                    (item) => item.value === data?.application?.purpose
                  ),
                };
              }
              return {
                purpose: data?.purpose,
                other_purpose: data?.other_purpose || "",
              };
            });

            setUploadedFiles(data?.uploaded_files || []);
          },
          (error) => console.log(error)
        );
    }
  }, [openModal, isUpdate, specialPermitApplicationId, purposeOptions]);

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
        2;
      }
    });
    return formData;
  };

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

  const viewExisting = (path) => {
    getImageHandle({
      path,
      url: "api/client/attachment",
      showLoader: true,
    });
    toggleIsViewerOpen();
  };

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
      onView={() => viewExisting(uploadedFiles?.[name])}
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
          icon="mdi-bank-outline"
          eyebrow={isUpdate ? "Update request" : "Certificate request"}
          title="Mayor's Certificate"
          description="Choose a purpose and upload your clearances. We'll review them before issuing the certificate."
          toggle={toggleModal}
        />
        <Formik
          innerRef={formikRef}
          enableReinitialize
          validateOnChange={true}
          validateOnBlur={true}
          validationSchema={createMayorsCertificateSchema(isUpdate)}
          initialValues={{
            type: "mayors_permit",
            purpose: existingData?.purpose || null,
            other_purpose: existingData?.other_purpose || "",
            police_clearance: null,
            community_tax_certificate: null,
            barangay_clearance: null,
            fiscal_clearance: null,
            court_clearance: null,
            certificate_of_ordination: null,
            s_e_c_certificate: null,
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
                          value={props.values.purpose || null}
                          onChange={(selectedOption) => {
                            const label = selectedOption?.label;
                            setotherPurpose(label === "Others");
                            props.setFieldValue(
                              "purpose",
                              selectedOption || null
                            );
                          }}
                          onBlur={() => props.setFieldTouched("purpose", true)}
                          options={purposeOptions}
                          placeholder="Select a purpose"
                        />
                      </div>
                      {props.touched.purpose && props.errors.purpose && (
                        <FormFeedback className="d-block">
                          {props.errors.purpose}
                        </FormFeedback>
                      )}
                    </FormGroup>

                    {otherPurpose && (
                      <Row className="mb-2">
                        <BasicInputField
                          col={12}
                          label="Specify Other Purpose"
                          name="other_purpose"
                          type="text"
                          placeholder="Enter other purpose"
                          validation={props}
                          value={props.values.other_purpose}
                          touched={props.touched.other_purpose}
                          errors={props.errors.other_purpose}
                          required={true}
                        />
                      </Row>
                    )}

                    <FormSection
                      title="Clearances"
                      required={!isUpdate}
                      hint="PDF, JPG or PNG"
                    >
                      <DocumentList>
                        {REQUIRED_DOCS.map((doc) => renderDocRow(props, doc))}
                      </DocumentList>
                    </FormSection>

                    <FormSection
                      title="Supporting documents"
                      hint="Optional · only if they apply to you"
                    >
                      <DocumentList>
                        {OPTIONAL_DOCS.map((doc) => renderDocRow(props, doc))}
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
                      const formik = {
                        ...formikRef.current?.values,
                        special_permit_application_id:
                          specialPermitApplicationId,
                      };
                      const formData = getFormData(formik);

                      handleSubmit(
                        {
                          url: isUpdate
                            ? "api/client/special-permit/mayors-permit/update"
                            : "api/client/special-permit/mayors-permit",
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

export default MayorsCertificateModal;
