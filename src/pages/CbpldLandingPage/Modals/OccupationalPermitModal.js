import React, { useState, useRef, useEffect } from "react";
import {
  Button,
  Modal,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Table,
  Form,
  Row,
  Col,
  Input,
  Label,
  Spinner,
  FormFeedback,
} from "reactstrap";

import { Formik } from "formik";
import useSubmit from "hooks/Common/useSubmit";
import axios from "axios";
import Swal from "sweetalert2";
import "sweetalert2/dist/sweetalert2.min.css";
import * as Yup from "yup";
import PrivateImageViewer from "../SpecialPermit/Common/PrivateImageViewer";
import BasicInputField from "components/Forms/BasicInputField";
import { useSelector } from "react-redux";
import ReactSimpleImageViewer from "react-simple-image-viewer";
import useGetImage from "hooks/Common/useGetImage";
import IdPictureModal from "./IdPictureModal";
import useImageCompressor from "hooks/Common/useImageCompressor";
import { Link } from "react-router-dom/cjs/react-router-dom.min";
import {
  PermitModalHeader,
  DocumentProgress,
  FormSection,
  DocumentList,
  DocumentRow,
  PermitModalFooter,
  countProvided,
} from "./PermitForm";

// index = slot in useImageCompressor's error/file arrays; id_picture has its own camera/cropper row
const REQUIRED_DOCS = [
  {
    name: "certificate_of_employment",
    label: "Certificate of Employment",
    index: 0,
  },
  {
    name: "community_tax_certificate",
    label: "Community Tax Certificate",
    index: 1,
  },
];

function OccupationalPermitModal({
  openModal,
  toggleModal,
  mode = "create", // "create" or "update"
  title = "Occupational Permit",
  fetchUrl,
  submitUrl,
  applicationId,
  isUpdate = false,
  toggleRefresh = () => {},
}) {
  const handleSubmit = useSubmit();
  const formikRef = useRef(null);
  const [tableData, setTableData] = useState(null);
  const [isFetching, setIsFetching] = useState(false);
  // { mode: "camera" | "upload", image? } while the ID picture window is open
  const [idPictureFor, setIdPictureFor] = useState(null);
  const [uploadedFile, setUploadedFiles] = useState({});
  const [imageViewer, setOpenImageViewer] = useState(false);
  const [viewImage, setViewImage] = useState();
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const fileInputRef = useRef();
  const {
    isFetching: getImageIsFetching,
    currentImage,
    getImageHandle,
  } = useGetImage();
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

  const user = useSelector((state) => state.user);
  // backend also rejects; this only blocks submit early with a clear message
  const missingEmergencyContact =
    mode === "create" && tableData && !tableData.has_emergency_contact;

  const handleClick = () => {
    // reset so picking the same file again still fires onChange
    fileInputRef.current.value = "";
    fileInputRef.current.click();
  };
  const handleChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setIdPictureFor({ mode: "upload", image: URL.createObjectURL(file) });
  };
  const onIdPictureDone = (image) => {
    formikRef.current.setFieldValue(`id_picture`, image);
    setIdPictureFor(null);
  };
  const validationSchema = Yup.object().shape({
    type: Yup.string().required(),

    id: Yup.mixed().nullable(),

    company_name: Yup.string().nullable(),
    company_address: Yup.string().nullable(),
    position: Yup.string().nullable(),

    certificate_of_employment: Yup.mixed().required(
      "Certificate of employment is required"
    ),

    community_tax_certificate: Yup.mixed().required(
      "Community tax certificate is required"
    ),

    id_picture: Yup.mixed().required("ID picture is required"),
    training_certificate: Yup.mixed().notRequired(),
  });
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
  useEffect(() => {
    if (openModal && fetchUrl) {
      const fetchData = async () => {
        try {
          setIsFetching(true);
          const response = await axios({
            method: "GET",
            url: fetchUrl,
            params: {
              special_permit_application_id: applicationId || null,
            },
          });
          if (mode === "update") {
            const res = response.data;
            setTableData({
              id: res?.special_permit_application_id,
              monnthly_income: res?.occupation_details?.monthly_income,
              company_name: res?.occupation_details?.company_name,
              full_address: res?.occupation_details?.full_address,
              position: res?.occupation_details?.position,
              monthly_income: res?.occupation_details?.monthly_income,
              company_type: res?.occupation_details?.company_type,
            });
            setUploadedFiles({ ...res?.uploaded_files });
          } else {
            setTableData(response.data);
          }
          setIsFetching(false);
        } catch (err) {
          console.log(err);
        } finally {
          setIsFetching(false);
        }
      };

      fetchData();
    }
  }, [openModal, fetchUrl]);

  const toggleIsViewerOpen = () => {
    setIsViewerOpen((prev) => !prev);
  };

  const getFormData = (object) => {
    const formData = new FormData();
    Object.keys(object).forEach((key) => {
      const value = object[key];
      if (value instanceof File || value instanceof Blob) {
        formData.append(key, value);
      } else if (Array.isArray(value)) {
        value.forEach((v) => formData.append(`${key}[]`, v));
      } else if (typeof value === "object" && value !== null) {
        formData.append(key, JSON.stringify(value));
      } else {
        formData.append(key, value);
      }
    });
    return formData;
  };

  const toggleImageViewer = () => {
    setOpenImageViewer((prev) => !prev);
  };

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
    { name, label, hint, index, accept },
    extra = {}
  ) => (
    <DocumentRow
      key={name}
      label={label}
      hint={hint}
      accept={accept}
      file={props.values[name]}
      hasExisting={isUpdate && uploadedFile?.[name]}
      disabled={isCompressing}
      warning={index !== undefined ? compressionErrors[index] : null}
      error={props.touched[name] && props.errors[name]}
      onSelect={(e) => handleFileChange(e, name, index, props)}
      onRemove={() => {
        if (index !== undefined) removeImage(index);
        props.setFieldValue(name, "");
      }}
      onView={() => viewExisting(uploadedFile?.[name])}
      {...extra}
    />
  );

  return (
    <>
      {isViewerOpen && !getImageIsFetching && currentImage && (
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
      <PrivateImageViewer
        toggleModal={toggleImageViewer}
        openModal={imageViewer}
        path={viewImage}
      />
      {idPictureFor && (
        <IdPictureModal
          isOpen
          toggle={() => setIdPictureFor(null)}
          initialMode={idPictureFor.mode}
          initialImage={idPictureFor.image}
          onDone={onIdPictureDone}
        />
      )}

      <Modal
        isOpen={openModal}
        toggle={toggleModal}
        backdrop="static"
        fade
        className="modal-dialog-centered pf-dialog"
        modalClassName="pf-modal"
      >
        <PermitModalHeader
          icon="mdi-briefcase-outline"
          eyebrow={mode === "create" ? "Permit request" : "Update request"}
          title={title}
          description="Check your occupation details and upload the requirements. We'll review them before issuing the permit."
          toggle={toggleModal}
        />

        <Formik
          innerRef={formikRef}
          enableReinitialize
          validationSchema={isUpdate ? null : validationSchema}
          validateOnChange={!isUpdate}
          validateOnBlur={!isUpdate}
          initialValues={{
            type: "occupational_permit",
            id: tableData?.id || null,
            certificate_of_employment: "",
            community_tax_certificate: "",
            id_picture: "",
            training_certificate: "",
            company_name: tableData?.company_name || "",
            company_address: tableData?.full_address || "",
            position: tableData?.position || "",
            no_cedula: false,
          }}
          onSubmit={handleSubmit}
        >
          {(props) => {
            const requiredNames = REQUIRED_DOCS.map((d) => d.name).concat(
              "id_picture"
            );
            const provided = countProvided(
              requiredNames,
              props.values,
              isUpdate ? uploadedFile : null
            );
            const missingDocs = requiredNames.length - provided;
            const missing = [
              missingEmergencyContact && "an emergency contact in your profile",
              missingDocs > 0 &&
                `${missingDocs} requirement${missingDocs > 1 ? "s" : ""}`,
            ].filter(Boolean);

            return (
              <>
                <ModalBody>
                  <Form>
                    {isFetching ? (
                      <div className="text-center">
                        <Spinner color="primary">Loading ...</Spinner>
                      </div>
                    ) : (
                      <>
                        {tableData && !tableData.company_name && (
                          <div className="alert alert-danger d-flex align-items-center gap-2">
                            <i className="mdi mdi-information-outline fs-4"></i>
                            <span>
                              Please update your occupational details in your
                              profile.{" "}
                              <Link
                                to="/client/profile"
                                className="alert-link text-decoration-underline"
                              >
                                click here
                              </Link>
                            </span>
                          </div>
                        )}
                        {missingEmergencyContact && (
                          <div className="alert alert-danger d-flex align-items-center gap-2">
                            <i className="mdi mdi-alert-outline fs-4"></i>
                            <span>
                              You have no emergency contact on file. Please add
                              your emergency contact in your profile before
                              applying.{" "}
                              <Link
                                to="/client/profile"
                                className="alert-link text-decoration-underline"
                              >
                                click here
                              </Link>
                            </span>
                          </div>
                        )}

                        <DocumentProgress
                          uploaded={provided}
                          total={requiredNames.length}
                        />

                        <FormSection
                          title="Occupation details"
                          hint="From your profile"
                        >
                          <Row>
                            <BasicInputField
                              col={12}
                              label="Company Name"
                              name="company_name"
                              type="text"
                              value={props.values.company_name}
                              touched={props.touched.company_name}
                              errors={props.errors.company_name}
                              validation={props}
                              disable={true}
                            />
                            <BasicInputField
                              col={12}
                              label="Company Address"
                              name="company_address"
                              type="text"
                              value={props.values.company_address}
                              touched={props.touched.company_address}
                              errors={props.errors.company_address}
                              validation={props}
                              disable={true}
                            />
                            <BasicInputField
                              col={12}
                              label="Occupation"
                              name="position"
                              type="text"
                              value={props.values.position}
                              touched={props.touched.position}
                              errors={props.errors.position}
                              validation={props}
                              disable={true}
                            />
                          </Row>
                        </FormSection>

                        <FormSection
                          title="Requirements"
                          required={!isUpdate}
                          hint="PDF, JPG or PNG"
                        >
                          <DocumentList>
                            {REQUIRED_DOCS.map((doc) =>
                              renderDocRow(props, doc)
                            )}
                            {renderDocRow(
                              props,
                              {
                                name: "id_picture",
                                label: "ID Picture",
                                hint: "Take a picture or upload an image",
                              },
                              {
                                preview: props.values?.id_picture || null,
                                actions: (
                                  <>
                                    <button
                                      type="button"
                                      className="pf-btn-upload"
                                      onClick={() =>
                                        setIdPictureFor({ mode: "camera" })
                                      }
                                      aria-label="Take ID picture"
                                    >
                                      <i className="mdi mdi-camera"></i>
                                      <span>Camera</span>
                                    </button>
                                    <button
                                      type="button"
                                      className="pf-btn-upload"
                                      onClick={handleClick}
                                      aria-label="Upload ID picture"
                                    >
                                      <i className="mdi mdi-upload"></i>
                                      <span>Upload</span>
                                    </button>
                                    <input
                                      type="file"
                                      accept="image/*"
                                      ref={fileInputRef}
                                      style={{ display: "none" }}
                                      onChange={handleChange}
                                    />
                                  </>
                                ),
                              }
                            )}
                          </DocumentList>
                        </FormSection>

                        <FormSection
                          title="Supporting documents"
                          hint="Optional · only if they apply to you"
                        >
                          <DocumentList>
                            {renderDocRow(
                              props,
                              {
                                name: "training_certificate",
                                label: "Training Certificate",
                                hint: "For massage therapists",
                                accept: "image/*",
                              },
                              {
                                // kept uncompressed, as before
                                onSelect: (event) =>
                                  props.setFieldValue(
                                    "training_certificate",
                                    event.currentTarget.files[0]
                                  ),
                              }
                            )}
                          </DocumentList>
                        </FormSection>
                      </>
                    )}
                  </Form>
                </ModalBody>
                <PermitModalFooter
                  missing={missing}
                  onCancel={toggleModal}
                  submitDisabled={missingEmergencyContact}
                  submitLabel={
                    mode === "create" ? "Submit application" : "Update permit"
                  }
                  onSubmit={async () => {
                    if (missingEmergencyContact) return;
                    // Validate form before submitting
                    const errors = await formikRef.current.validateForm();
                    formikRef.current.setTouched({
                      certificate_of_employment: true,
                      community_tax_certificate: true,
                      id_picture: true,
                      training_certificate: true,
                    });

                    if (Object.keys(errors).length > 0) {
                      return;
                    }

                    const params = {
                      ...formikRef.current.values,
                      special_permit_application_id: applicationId,
                    };
                    const formData = getFormData(params);
                    handleSubmit(
                      {
                        url: submitUrl,
                        headers: { "Content-Type": "multipart/form-data" },
                        message: {
                          title: "Are you sure you want to submit?",
                          failedTitle: "FAILED",
                          success: "Success!",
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
      </Modal>
    </>
  );
}

export default OccupationalPermitModal;
